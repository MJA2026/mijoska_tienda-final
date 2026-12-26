-- MIJOSKA. Proyecto Supabase NUEVO. Editá las 2 líneas de abajo y ejecutá todo.
begin;
create temp table adm on commit drop as select
 'admin@mijoska.com'::text correo,
 'CAMBIAR_CLAVE'::text clave;
do $$ declare v uuid:=gen_random_uuid(); a record; begin
 select * into a from adm;
 if a.clave='CAMBIAR_CLAVE' or length(a.clave)<8 then raise exception 'Poné una clave propia de 8+ caracteres'; end if;
 insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change,email_change_token_new)
 values('00000000-0000-0000-0000-000000000000',v,'authenticated','authenticated',a.correo,extensions.crypt(a.clave,extensions.gen_salt('bf')),now(),'{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','');
 insert into auth.identities(id,user_id,provider_id,identity_data,provider,created_at,updated_at)
 values(gen_random_uuid(),v,v::text,jsonb_build_object('sub',v::text,'email',a.correo),'email',now(),now());
 create table public.admins(id uuid primary key references auth.users on delete cascade);
 insert into public.admins values(v);
end $$;
create function es_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from admins where id=auth.uid()) $$;
create table config(id int primary key check(id=1), sinpe_numero text not null default '', sinpe_titular text not null default '',
 envio_expres int not null default 2500 check(envio_expres>=0), envio_correos int not null default 3500 check(envio_correos>=0));
insert into config(id) values(1);
create table productos(id uuid primary key default gen_random_uuid(), nombre text not null, categoria text not null default 'Joyas',
 materiales text not null default '', medidas text not null default '', precio int not null check(precio>0), costo int not null default 0,
 stock int not null default 1 check(stock>=0), foto text, activo boolean not null default true);
create table pedidos(id bigint generated always as identity primary key, clave uuid unique not null, fecha timestamptz not null default now(),
 nombre text not null, telefono text not null, entrega text not null check(entrega in ('Retiro','Expres','Correos')),
 datos jsonb not null default '{}', items jsonb not null, subtotal int not null, envio int not null, total int not null,
 costo int not null, comprobante text not null, estado text not null default 'Por verificar' check(estado in ('Por verificar','Pagado','Entregado','Anulado')));
create table gastos(id bigint generated always as identity primary key, fecha date not null default current_date, concepto text not null, monto int not null check(monto>0));
alter table admins enable row level security;
alter table config enable row level security;
alter table productos enable row level security;
alter table pedidos enable row level security;
alter table gastos enable row level security;
create policy ver on config for select using(true);
create policy adm on config for update using(es_admin()) with check(es_admin());
create policy ver on productos for select using(activo or es_admin());
create policy adm on productos for all using(es_admin()) with check(es_admin());
create policy ver on pedidos for select using(es_admin());
create policy adm on gastos for all using(es_admin()) with check(es_admin());
-- el público nunca ve costos
revoke select on productos from anon;
grant select(id,nombre,categoria,materiales,medidas,precio,stock,foto,activo) on productos to anon;

create function crear_pedido(p jsonb) returns bigint language plpgsql security definer set search_path=public as $$
declare r record; pr productos; v_items jsonb:='[]'; v_sub int:=0; v_costo int:=0; v_env int; v_id bigint;
 e text:=p->>'entrega'; d jsonb:=coalesce(p->'datos','{}'); k text;
begin
 select id into v_id from pedidos where clave=(p->>'clave')::uuid; if found then return v_id; end if;
 if length(trim(coalesce(p->>'nombre','')))<2 or length(regexp_replace(coalesce(p->>'telefono',''),'\D','','g'))<8 then raise exception 'Revisá nombre y teléfono'; end if;
 foreach k in array case e when 'Retiro' then '{}'::text[] when 'Expres' then '{gps,senas}' when 'Correos' then '{provincia,canton,distrito,direccion}' end loop
  if trim(coalesce(d->>k,''))='' then raise exception 'Falta: %',k; end if;
 end loop;
 if not exists(select 1 from storage.objects where bucket_id='comprobantes' and name=p->>'comprobante' and name like (p->>'clave')||'/%') then raise exception 'Falta el comprobante SINPE'; end if;
 for r in select id,sum(cantidad)::int c from jsonb_to_recordset(p->'items') x(id uuid,cantidad int) group by id order by id loop
  select * into pr from productos where id=r.id and activo for update;
  if not found or r.c<1 or pr.stock<r.c then raise exception 'Una pieza ya está agotada'; end if;
  update productos set stock=stock-r.c where id=r.id;
  v_items:=v_items||jsonb_build_object('id',r.id,'nombre',pr.nombre,'cantidad',r.c,'precio',pr.precio);
  v_sub:=v_sub+pr.precio*r.c; v_costo:=v_costo+pr.costo*r.c;
 end loop;
 if v_sub=0 then raise exception 'Carrito vacío'; end if;
 select case e when 'Expres' then envio_expres when 'Correos' then envio_correos else 0 end into v_env from config;
 if v_sub+v_env<>(p->>'total')::int then raise exception 'Cambió el precio. Recargá la página.'; end if;
 insert into pedidos(clave,nombre,telefono,entrega,datos,items,subtotal,envio,total,costo,comprobante)
 values((p->>'clave')::uuid,p->>'nombre',p->>'telefono',e,d,v_items,v_sub,v_env,v_sub+v_env,v_costo,p->>'comprobante') returning id into v_id;
 return v_id;
end $$;

create function cambiar_estado(p_id bigint,p_estado text) returns void language plpgsql security definer set search_path=public as $$
declare o pedidos; begin
 if not es_admin() then raise exception 'No autorizado'; end if;
 select * into o from pedidos where id=p_id for update;
 if o.estado='Anulado' then raise exception 'Ya está anulado'; end if;
 update pedidos set estado=p_estado where id=p_id;
 if p_estado='Anulado' then
  update productos pr set stock=pr.stock+x.cantidad from jsonb_to_recordset(o.items) x(id uuid,cantidad int) where pr.id=x.id;
 end if;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('joyas','joyas',true,8388608,'{image/jpeg,image/png,image/webp}'),
 ('comprobantes','comprobantes',false,8388608,'{image/jpeg,image/png,image/webp}');
create policy joyas_adm on storage.objects for all to authenticated using(bucket_id='joyas' and es_admin()) with check(bucket_id='joyas' and es_admin());
create policy comp_subir on storage.objects for insert to anon,authenticated with check(bucket_id='comprobantes');
create policy comp_ver on storage.objects for select to authenticated using(bucket_id='comprobantes' and es_admin());
commit;

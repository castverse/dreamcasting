-- 156 열린 배역에 배역 유형 16 배정(roles.rtype)과 배역 탭 유형 필터
alter table roles add column if not exists rtype text check (rtype ~ '^[WC][LD][MP][GA]$');
alter table roles add column if not exists rtype_src text;
update roles r set rtype = v.code, rtype_src = 'claude-1201' from (values (135,'WLPA'),(136,'WLMA'),(137,'WLMG'),(138,'CDMG'),(139,'WLPG'),(140,'CDMA'),(141,'CDPG'),(146,'WDPA'),(147,'WDPA'),(142,'WDPG'),(143,'CDPG'),(144,'CDPA'),(15,'WDMG'),(16,'WDPG'),(17,'CLPA'),(45,'WDPA'),(46,'CDMG'),(47,'CDMA'),(48,'WDMG'),(69,'WDPA'),(71,'WLPA'),(5,'CDPG'),(6,'CLPG'),(116,'CDMG'),(117,'WDMG'),(118,'WLMA'),(119,'WLMG'),(18,'WLPA'),(19,'CLMA'),(27,'WLPG'),(49,'CDMA'),(50,'CLMG'),(51,'WLMG'),(52,'CLMA'),(110,'WLPG'),(111,'WLMG'),(112,'CDMA'),(113,'CLMA'),(32,'CDMA'),(33,'CDPA'),(96,'WLMA'),(97,'WLMA'),(29,'WDPG'),(30,'WDMG'),(31,'WLPG'),(85,'WDMG'),(86,'WLMA'),(12,'CDPG'),(14,'CLMG'),(131,'WLMG'),(132,'CLPG'),(133,'CLMG'),(134,'WDPG'),(66,'CLMG'),(67,'WLPA'),(68,'WLPG'),(42,'CLMG'),(43,'WLPA'),(44,'WLPG'),(22,'CDMA'),(23,'WDPG'),(34,'WLMA'),(35,'CLPG'),(120,'WLPA'),(121,'CLMG'),(122,'WLMG'),(9,'CLPG'),(10,'WDMG'),(101,'CLMA'),(102,'WLMG'),(103,'CLPA'),(98,'WDMG'),(99,'WDMG'),(53,'WLMA'),(54,'CLPG'),(55,'WLPG'),(56,'WDMG'),(106,'CLMG'),(107,'WLMG'),(108,'WLPG'),(109,'CLMA'),(89,'CDMG'),(90,'CLMA'),(91,'CDMA'),(81,'WLPG'),(82,'WDMG'),(83,'CLPA'),(84,'WLMA'),(36,'WLPG'),(37,'WLMG'),(38,'CLPG'),(39,'WDMA'),(40,'CLMA'),(41,'CDPA'),(73,'CLPG'),(74,'CLMA'),(75,'WLPA'),(76,'CDMA'),(1,'WLMA'),(2,'CLMA'),(3,'CLPA'),(4,'WDMA'),(93,'WDMG'),(94,'WLMA'),(95,'WLMG'),(20,'WLPG'),(21,'WLMA'),(57,'CLMG'),(58,'CLMA'),(59,'CDMA'),(60,'CLMG'),(24,'WLPA'),(25,'WLMG'),(26,'WLPG'),(62,'WDPG'),(8,'WLPG'),(77,'WLMG'),(78,'CLMA'),(79,'WDMG'),(80,'WLMG')) v(id, code) where r.id = v.id and r.rtype is null;

create or replace function public.role_catalog(tag text DEFAULT NULL::text)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  with rs as (
    select ro.id, ro.ch, ro.descr, ro.slot, ro.stage, ro.gender, ro.rtype, t.id tid, t.title, t.cat, coalesce(t.work->>'poster','') poster, t.closes_at,
      (select jsonb_agg(jsonb_build_object('id', d.id, 'g', d.grp, 'l', d.label) order by rt.main desc, d.ord) from role_tag rt join role_tag_def d on d.id = rt.tag_id where rt.role_id = ro.id and rt.status = 'live') tags,
      (select jsonb_build_object('name', c.name, 'pid', c.person_id, 'v', z.s) from (select v.candidate_id, sum(v.weight) s from votes v where v.role_id = ro.id group by 1 order by 2 desc limit 1) z join candidates c on c.id = z.candidate_id) top,
      (select count(*) from candidates c where c.role_id = ro.id) cands,
      exists (select 1 from votes v where v.role_id = ro.id and v.user_id = auth.uid()) mine
    from roles ro join topics t on t.id = ro.topic_id
    where coalesce(t.opens_at, now()) <= now() and t.closed_at is null and coalesce(t.auto->>'status','') <> 'pending' and coalesce(ro.kind,'cast') <> 'opt'
      and (role_catalog.tag is null
        or (role_catalog.tag ~ '^[WC][LD][MP][GA]$' and ro.rtype = role_catalog.tag)
        or exists (select 1 from role_tag rt where rt.role_id = ro.id and rt.tag_id = role_catalog.tag and rt.status = 'live')))
  select jsonb_build_object(
    'roles', coalesce((select jsonb_agg(to_jsonb(rs) order by rs.closes_at, rs.title, rs.id) from rs), '[]'),
    'counts', (select jsonb_object_agg(tag_id, n) from (select rt.tag_id, count(*) n from role_tag rt join roles ro on ro.id = rt.role_id join topics t on t.id = ro.topic_id
               where rt.status = 'live' and coalesce(t.opens_at, now()) <= now() and t.closed_at is null and coalesce(t.auto->>'status','') <> 'pending' group by 1) c),
    'tcounts', (select jsonb_object_agg(rtype, n) from (select ro.rtype, count(*) n from roles ro join topics t on t.id = ro.topic_id
               where ro.rtype is not null and coalesce(t.opens_at, now()) <= now() and t.closed_at is null and coalesce(t.auto->>'status','') <> 'pending' and coalesce(ro.kind,'cast') <> 'opt' group by 1) c)) $function$;

-- 운영 화면에서 배역 유형 고치기
create or replace function public.role_rtype_set(rid bigint, code text) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform op_check();
  if code is not null and code !~ '^[WC][LD][MP][GA]$' then raise exception '유형 코드가 올바르지 않아요'; end if;
  update roles set rtype = code, rtype_src = 'op' where id = rid;
end $$;
grant execute on function public.role_rtype_set(bigint, text) to authenticated;

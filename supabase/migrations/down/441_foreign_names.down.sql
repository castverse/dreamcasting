-- 441 되돌리기. 이전 값은 적용 직전 backup_table로 남긴 backup.people_<시각>, backup.candidates_<시각>, backup.actor_meta_<시각>, backup.arc_en_name_<시각>에 있음(<시각>을 바꿔 넣음)
-- update people p set aliases = b.aliases, name_en = b.name_en, region = b.region from backup.people_<시각> b where b.id = p.id and (p.aliases, p.name_en, p.region) is distinct from (b.aliases, b.name_en, b.region);
-- update candidates c set person_id = b.person_id, name = b.name from backup.candidates_<시각> b where b.id = c.id and b.name in ('아놀드 슈왈츠제네거','제이컵 엘로디','찰스 멜턴','대니얼 헤니');
delete from arc_en_name a using people p where p.id = a.person_id and a.src = 'hand' and p.tmdb_id in (215055, 68842, 61697, 10883, 82093, 145360);
update actor_meta set disp = '스티븐 연 (Steven Yeun)', lang = 'ko' where name = '스티븐 연';
delete from tmdb_cache where updated_at = '2099-01-01' and k in ('orig:앨버트 피니','orig:조시 플리터','orig:서맨사 콜리','orig:고니시 료세이','orig:고바야시 아야코','orig:사토 야스에','orig:이즈미 핀코','orig:다니엘라 피네다','orig:쿠보타 마사타카','orig:증려','orig:장묘이','orig:장약남','orig:진곤','orig:진흠해','orig:천두링','orig:정업성','orig:조미','orig:이토 시로');
select arc_meta_refresh();

-- Параметры передаются сервером отдельно от текста SQL.
-- @1 Приложения по фрагменту названия
SELECT * FROM computer.application
WHERE name COLLATE "pg_c_utf8" ILIKE '%' || $1 || '%' ORDER BY name,version;

-- @2 Старше пяти лет с приоритетом по аудиториям
SELECT c.id_computer,r.room_number,s.purchase_date,s.price,
 extract(year FROM age(current_date,s.purchase_date))::int AS years,
 extract(month FROM age(current_date,s.purchase_date))::int AS months,
 row_number() OVER (PARTITION BY r.id_room ORDER BY s.purchase_date,c.id_computer) AS priority
FROM computer.computer c JOIN computer.room r USING(id_room) JOIN computer.assembly s USING(id_assembly)
WHERE s.purchase_date < current_date - interval '5 years'
ORDER BY r.room_number,priority;

-- @3 Покупки за период. По умолчанию последние пять лет
SELECT c.id_computer,r.room_number,s.purchase_date,s.price,concat_ws(' ',e.last_name,e.first_name,e.patronymic) employee
FROM computer.computer c JOIN computer.room r USING(id_room) JOIN computer.assembly s USING(id_assembly)
JOIN computer.employee e USING(id_employee)
WHERE s.purchase_date BETWEEN coalesce($1::date,(current_date-interval '5 years')::date) AND coalesce($2::date,current_date)
ORDER BY s.purchase_date DESC,c.id_computer;

-- @4 Техника в аудитории
SELECT d.id_computer,d.processor,d.ram_capacity,d.operating_system,d.id_employee,d.employee,d.price,
 (SELECT count(*) FROM computer.installed_applications i WHERE i.id_computer=c.id_computer) AS app_count
FROM computer.computer c JOIN computer.computer_details d USING(id_computer)
WHERE c.id_room=$1 ORDER BY c.id_computer;

-- @5 Ведомость сотрудника
SELECT c.id_employee,concat_ws(' ',e.last_name,substring(e.first_name,1,1)||'.',substring(e.patronymic,1,1)||'.') AS employee,
 c.id_computer,r.room_number,s.price,count(*) OVER w AS units,sum(s.price) OVER w AS amount
FROM computer.computer c JOIN computer.employee e USING(id_employee) JOIN computer.room r USING(id_room)
JOIN computer.assembly s USING(id_assembly)
WHERE ($1::int IS NULL OR e.id_employee=$1)
WINDOW w AS (PARTITION BY c.id_employee)
ORDER BY employee,c.id_employee,c.id_computer;

-- @6 Фильтры каталога. Объём всех дисков считается до отбора по типу
SELECT d.*,coalesce(disks.capacity,0) disk_total
FROM computer.computer_details d JOIN computer.assembly s USING(id_assembly)
LEFT JOIN (
 SELECT id_assembly,sum(n.capacity::bigint*a.quantity) capacity,array_agg(n.storage_type::text) types
 FROM computer.assembly_storage a JOIN computer.storage_drive n USING(id_storage_drive) GROUP BY id_assembly
) disks USING(id_assembly)
WHERE ($1::int IS NULL OR d.id_room=$1) AND ($2::int IS NULL OR d.id_employee=$2)
 AND ($3::int IS NULL OR s.id_processor=$3) AND ($4::int IS NULL OR d.id_operating_system=$4)
 AND d.ram_capacity BETWEEN coalesce($5::int,0) AND coalesce($6::int,2147483647)
 AND ($7::text IS NULL OR d.memory_type::text=$7)
 AND ($8::text IS NULL OR $8=ANY(disks.types)) AND coalesce(disks.capacity,0)>=coalesce($9::int,0)
 AND ($10::date IS NULL OR d.purchase_date >= $10) AND ($11::date IS NULL OR d.purchase_date <= $11)
 AND concat_ws(' ', 'ПК-'||lpad(d.id_computer::text,greatest(3,length(d.id_computer::text)),'0'),d.processor,d.employee,d.room_number,d.operating_system,d.graphics_adapter,d.applications)
 COLLATE "pg_c_utf8" ILIKE '%'||$12||'%'
 AND ($13::int[] IS NULL OR d.id_computer=ANY($13))
ORDER BY d.id_computer;

-- @7 Фильтр программ. Один идентификатор на ПК, без дубликатов
SELECT c.id_computer FROM computer.computer c
WHERE CASE $1::text
 WHEN 'empty' THEN NOT EXISTS (SELECT 1 FROM computer.installed_applications i WHERE i.id_computer=c.id_computer)
 WHEN 'any' THEN EXISTS (SELECT 1 FROM computer.installed_applications i WHERE i.id_computer=c.id_computer AND i.id_application=ANY($2::int[]))
 WHEN 'none' THEN NOT EXISTS (SELECT 1 FROM computer.installed_applications i WHERE i.id_computer=c.id_computer AND i.id_application=ANY($2::int[]))
 WHEN 'all' THEN true = ALL (
  SELECT EXISTS (SELECT 1 FROM computer.installed_applications i WHERE i.id_computer=c.id_computer AND i.id_application=wanted.id)
  FROM unnest($2::int[]) AS wanted(id))
 ELSE false END;

-- @8 Модернизация. Порог памяти и список устаревших процессоров
WITH aged AS (
 SELECT id_computer FROM computer.computer JOIN computer.assembly USING(id_assembly)
 WHERE purchase_date < current_date - interval '5 years'
), weak AS (
 SELECT id_computer FROM computer.computer JOIN computer.assembly USING(id_assembly) JOIN computer.ram USING(id_ram)
 WHERE module_count*module_capacity < $1 OR id_processor=ANY($2::integer[])
), candidates AS (SELECT * FROM aged UNION SELECT * FROM weak),
both_criteria AS (SELECT * FROM aged INTERSECT SELECT * FROM weak),
age_only AS (SELECT * FROM aged EXCEPT SELECT * FROM weak),
weak_only AS (SELECT * FROM weak EXCEPT SELECT * FROM aged)
SELECT d.id_computer,room_number,purchase_date,processor,ram_capacity,
 CASE WHEN b.id_computer IS NOT NULL THEN 'Замена' WHEN w.id_computer IS NOT NULL THEN 'Модернизация'
 WHEN a.id_computer IS NOT NULL THEN 'Наблюдение' END AS action
FROM candidates JOIN computer.computer_details d USING(id_computer)
LEFT JOIN both_criteria b USING(id_computer) LEFT JOIN age_only a USING(id_computer) LEFT JOIN weak_only w USING(id_computer)
ORDER BY b.id_computer IS NULL,w.id_computer IS NULL,purchase_date,d.id_computer;

-- @9 Перекрёстная ведомость по ОЗУ. Минимум машин до 8 ГБ включительно
SELECT r.room_number,count(*) FILTER (WHERE d.ram_capacity<=8) low,
 count(*) FILTER (WHERE d.ram_capacity>8 AND d.ram_capacity<=16) medium,
 count(*) FILTER (WHERE d.ram_capacity>16) high,count(d.id_computer) total
FROM computer.room r LEFT JOIN computer.computer_details d USING(id_room)
GROUP BY r.id_room,r.room_number HAVING count(*) FILTER (WHERE d.ram_capacity<=8)>=$1
ORDER BY r.room_number;

-- @10 Годы приобретения числящихся на учёте ПК, включая пустые годы
WITH RECURSIVE calendar(yr) AS (
 SELECT $1::int UNION ALL SELECT yr+1 FROM calendar WHERE yr<$2::int
)
SELECT yr,count(c.id_computer) total,coalesce(sum(s.price) FILTER (WHERE c.id_computer IS NOT NULL),0) amount
FROM calendar LEFT JOIN computer.assembly s ON extract(year FROM s.purchase_date)=yr
LEFT JOIN computer.computer c USING(id_assembly)
GROUP BY yr ORDER BY yr;


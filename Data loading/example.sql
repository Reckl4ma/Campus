BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL ROLE campus_admin;
SET LOCAL campus.login = 'Загрузка примера';

-- Демонстрационные пароли допустимы только в пустой учебной базе.
DO $$
DECLARE
    t text;
    filled boolean;
BEGIN
    IF (SELECT count(*) FROM computer.room
        WHERE building='3' AND floor=3 AND room_number IN ('3315','3316','3317')) <> 3 THEN
        RAISE EXCEPTION 'Не найдены требуемые аудитории';
    END IF;
    LOCK TABLE system.app_user IN SHARE ROW EXCLUSIVE MODE;
    IF EXISTS (SELECT 1 FROM system.app_user) THEN
        RAISE EXCEPTION 'Загрузка отменена. В системе уже есть учётные записи.';
    END IF;
    FOR t IN SELECT tablename FROM pg_tables
             WHERE schemaname='computer' AND tablename <> 'room' ORDER BY tablename LOOP
        EXECUTE format('LOCK TABLE computer.%I IN SHARE ROW EXCLUSIVE MODE', t);
        EXECUTE format('SELECT EXISTS (SELECT FROM computer.%I)', t) INTO filled;
        IF filled THEN
            RAISE EXCEPTION 'Загрузка отменена. Таблица % уже содержит данные.', t;
        END IF;
    END LOOP;
END $$;

CALL system.create_user('admin', 'UiDemo452Temp', 'администратор');
CALL system.create_user('reader', 'UiReader452Temp', 'пользователь');

INSERT INTO computer.employee VALUES (1,'Соколова','Анна','Сергеевна'),(2,'Орлов','Алексей','Игоревич'),(3,'Белов','Дмитрий','Петрович');
INSERT INTO computer.manufacturer VALUES
('1','AMD'),
('2','Intel'),
('3','NVIDIA'),
('4','Kingston'),
('5','Seagate'),
('6','Samsung');
INSERT INTO computer.model VALUES
('1','1','Ryzen 5 3600'),
('2','1','Ryzen 5 5600G'),
('3','1','Radeon RX 580'),
('4','2','Core i5-10400F'),
('5','3','GeForce GTX 1660'),
('6','3','GeForce RTX 2060'),
('7','4','Fury Beast 8GB DDR4-3200'),
('8','4','Fury Beast 16GB DDR4-3200'),
('9','4','ValueRAM 16GB DDR4-3200'),
('10','4','KC600 256GB'),
('11','4','KC600 512GB'),
('12','5','BarraCuda 1TB'),
('15','2','Core i5-4570'),
('16','1','Ryzen 5 7600'),
('17','2','HD Graphics 4600'),
('18','1','Radeon Graphics (Ryzen 5 7600)'),
('19','4','ValueRAM 4GB DDR3-1600'),
('20','4','Fury Beast 16GB DDR5-5600'),
('21','6','870 EVO 500GB');
INSERT INTO computer.processor VALUES
('1','1','6','12','3.60'),
('2','2','6','12','3.90'),
('3','4','6','12','2.90'),
('4','15','4','4','3.20'),
('5','16','6','12','3.80');
INSERT INTO computer.graphics_adapter VALUES
('1','5','Дискретная','6'),
('2','6','Дискретная','6'),
('3','3','Дискретная','8'),
('4','17','Встроенная','0'),
('5','18','Встроенная','0');
INSERT INTO computer.ram VALUES
('1','7','DDR4','1','8'),
('2','8','DDR4','1','16'),
('3','9','DDR4','2','16'),
('4','19','DDR3','1','4'),
('5','20','DDR5','2','16');
INSERT INTO computer.storage_drive VALUES
('1','10','SSD','256'),
('2','11','SSD','512'),
('3','12','HDD','1000'),
('4','21','SSD','500');
INSERT INTO computer.assembly VALUES
('1','1','1','1','45000.00','2019-09-15'),
('2','2','2','2','70000.00','2023-10-15'),
('3','3','3','3','80000.00','2020-02-20'),
('4','4','4','4','25000.00','2015-09-10'),
('5','5','5','5','65000.00','2025-08-15');
INSERT INTO computer.assembly_storage VALUES
('1','1','1'),
('2','2','1'),
('3','3','1'),
('4','3','1'),
('5','4','1'),
('5','3','1');
INSERT INTO computer.operating_system VALUES
('1','Windows 10','22H2','Pro','19045','x64'),
('2','Windows 11','23H2','Education','22631','x64'),
('3','Windows 11','24H2','Pro','26100','x64'),
('4','Windows 7','SP1','Professional','7601','x64');
INSERT INTO computer.application VALUES
('1','Visual Studio Code','1.103'),
('2','PostgreSQL','17'),
('3','Photoshop','25.12.4'),
('4','LibreOffice','7.6.7'),
('5','7-Zip','23.01'),
('6','Python','3.12.0');
INSERT INTO computer.computer (id_computer, id_assembly, id_operating_system, id_room, id_employee)
SELECT pc.id, pc.assembly, pc.os, room.id_room, pc.employee
FROM (VALUES
    (2, 2, 2, '3316', 2),
    (3, 3, 3, '3317', 3),
    (4, 1, 1, '3315', 1),
    (5, 1, 1, '3315', 1),
    (6, 1, 1, '3315', 1),
    (7, 2, 2, '3315', 1),
    (8, 2, 2, '3316', 2),
    (9, 2, 2, '3316', 2),
    (10, 2, 3, '3316', 2),
    (11, 3, 3, '3316', 2),
    (12, 3, 3, '3317', 3),
    (13, 3, 3, '3317', 3),
    (14, 1, 1, '3317', 3),
    (15, 2, 2, '3317', 3),
    (16, 4, 4, '3315', 1),
    (17, 4, 4, '3315', 1),
    (18, 5, 3, '3316', 2),
    (19, 5, 3, '3317', 3),
    (20, 5, 3, '3317', 3),
    (1, 1, 1, '3315', 1)
) AS pc(id, assembly, os, number, employee)
JOIN computer.room room ON room.room_number = pc.number
    AND room.building = '3' AND room.floor = 3;

INSERT INTO computer.installed_applications VALUES
('1','1'),
('1','2'),
('2','3'),
('1','5'),
('2','5'),
('4','5'),
('5','5'),
('6','5'),
('7','5'),
('8','5'),
('9','5'),
('10','5'),
('11','5'),
('12','5'),
('13','5'),
('14','5'),
('15','5'),
('16','5'),
('17','5'),
('18','5'),
('19','5'),
('20','5'),
('1','4'),
('2','4'),
('4','4'),
('5','4'),
('6','4'),
('7','4'),
('8','4'),
('9','4'),
('10','4'),
('11','4'),
('16','4'),
('17','4'),
('18','4'),
('18','6'),
('19','6'),
('20','6');
RESET ROLE;
SELECT setval(pg_get_serial_sequence('computer.employee','id_employee'),max(id_employee)) FROM computer.employee;
SELECT setval(pg_get_serial_sequence('computer.manufacturer','id_manufacturer'),max(id_manufacturer)) FROM computer.manufacturer;
SELECT setval(pg_get_serial_sequence('computer.model','id_model'),max(id_model)) FROM computer.model;
SELECT setval(pg_get_serial_sequence('computer.processor','id_processor'),max(id_processor)) FROM computer.processor;
SELECT setval(pg_get_serial_sequence('computer.graphics_adapter','id_graphics_adapter'),max(id_graphics_adapter)) FROM computer.graphics_adapter;
SELECT setval(pg_get_serial_sequence('computer.ram','id_ram'),max(id_ram)) FROM computer.ram;
SELECT setval(pg_get_serial_sequence('computer.storage_drive','id_storage_drive'),max(id_storage_drive)) FROM computer.storage_drive;
SELECT setval(pg_get_serial_sequence('computer.assembly','id_assembly'),max(id_assembly)) FROM computer.assembly;
SELECT setval(pg_get_serial_sequence('computer.operating_system','id_operating_system'),max(id_operating_system)) FROM computer.operating_system;
SELECT setval(pg_get_serial_sequence('computer.application','id_application'),max(id_application)) FROM computer.application;
SELECT setval(pg_get_serial_sequence('computer.computer','id_computer'),max(id_computer)) FROM computer.computer;
COMMIT;

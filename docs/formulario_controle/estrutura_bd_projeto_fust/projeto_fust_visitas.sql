-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: projeto_fust
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `visitas`
--

DROP TABLE IF EXISTS `visitas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `visitas` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `id_chamado` bigint unsigned NOT NULL,
  `id_parceiro` bigint unsigned NOT NULL,
  `data_agendamento` datetime DEFAULT NULL,
  `data_visita` datetime DEFAULT NULL,
  `status_codigo` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'AGENDADA',
  `observacao` text COLLATE utf8mb4_unicode_ci,
  `motivo_cancelamento` text COLLATE utf8mb4_unicode_ci,
  `motivo_nao_realizada` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_visitas_chamado` (`id_chamado`),
  KEY `idx_visitas_parceiro` (`id_parceiro`),
  KEY `idx_visitas_status` (`status_codigo`),
  KEY `idx_visitas_data_agendamento` (`data_agendamento`),
  KEY `idx_visitas_data_visita` (`data_visita`),
  CONSTRAINT `fk_visitas_chamado` FOREIGN KEY (`id_chamado`) REFERENCES `chamados` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_visitas_parceiro` FOREIGN KEY (`id_parceiro`) REFERENCES `parceiro` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_visitas_status` FOREIGN KEY (`status_codigo`) REFERENCES `status_visita` (`codigo`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `chk_visitas_data_status` CHECK ((((`status_codigo` in (_latin1'REALIZADA',_latin1'NAO_REALIZADA')) and (`data_visita` is not null)) or ((`status_codigo` in (_latin1'AGENDADA',_latin1'CANCELADA')) and (`data_visita` is null)))),
  CONSTRAINT `chk_visitas_motivo_cancelamento` CHECK (((`status_codigo` <> _latin1'CANCELADA') or ((`motivo_cancelamento` is not null) and (char_length(trim(`motivo_cancelamento`)) > 0)))),
  CONSTRAINT `chk_visitas_motivo_nao_realizada` CHECK (((`status_codigo` <> _latin1'NAO_REALIZADA') or ((`motivo_nao_realizada` is not null) and (char_length(trim(`motivo_nao_realizada`)) > 0))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-17 15:05:25

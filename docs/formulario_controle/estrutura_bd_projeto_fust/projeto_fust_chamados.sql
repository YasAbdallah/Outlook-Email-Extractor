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
-- Table structure for table `chamados`
--

DROP TABLE IF EXISTS `chamados`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chamados` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `id_inep` bigint unsigned NOT NULL,
  `numero_chamado_vivo` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `data_vivo` date DEFAULT NULL,
  `rat` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status_codigo` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDENTE AGENDAMENTO',
  `observacao` text COLLATE utf8mb4_unicode_ci,
  `pendencia` text COLLATE utf8mb4_unicode_ci,
  `trocar_equipamento` tinyint(1) DEFAULT NULL,
  `status_vivo` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `data_acionamento_parceiro` datetime DEFAULT NULL,
  `parceiro_responsavel_id` bigint unsigned DEFAULT NULL,
  `parceiro_implantacao_id` bigint unsigned DEFAULT NULL,
  `descricao_problema` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_chamados_numero_vivo` (`numero_chamado_vivo`),
  KEY `idx_chamados_inep` (`id_inep`),
  KEY `idx_chamados_status` (`status_codigo`),
  KEY `idx_chamados_parceiro_responsavel` (`parceiro_responsavel_id`),
  KEY `idx_chamados_parceiro_implantacao` (`parceiro_implantacao_id`),
  KEY `idx_chamados_data_vivo` (`data_vivo`),
  CONSTRAINT `fk_chamados_inep` FOREIGN KEY (`id_inep`) REFERENCES `inep` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_chamados_parceiro_implantacao` FOREIGN KEY (`parceiro_implantacao_id`) REFERENCES `parceiro` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_chamados_parceiro_responsavel` FOREIGN KEY (`parceiro_responsavel_id`) REFERENCES `parceiro` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_chamados_status` FOREIGN KEY (`status_codigo`) REFERENCES `status_chamado` (`codigo`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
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

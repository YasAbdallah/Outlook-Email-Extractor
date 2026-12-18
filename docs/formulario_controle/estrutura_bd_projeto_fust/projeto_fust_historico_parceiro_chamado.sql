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
-- Table structure for table `historico_parceiro_chamado`
--

DROP TABLE IF EXISTS `historico_parceiro_chamado`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `historico_parceiro_chamado` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `id_chamado` bigint unsigned NOT NULL,
  `tipo_vinculo` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `parceiro_anterior_id` bigint unsigned DEFAULT NULL,
  `parceiro_novo_id` bigint unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `observacao` text COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`id`),
  KEY `idx_hpc_chamado_data` (`id_chamado`,`created_at`),
  KEY `idx_hpc_parceiro_anterior` (`parceiro_anterior_id`),
  KEY `idx_hpc_parceiro_novo` (`parceiro_novo_id`),
  CONSTRAINT `fk_hpc_chamado` FOREIGN KEY (`id_chamado`) REFERENCES `chamados` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_hpc_parceiro_anterior` FOREIGN KEY (`parceiro_anterior_id`) REFERENCES `parceiro` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_hpc_parceiro_novo` FOREIGN KEY (`parceiro_novo_id`) REFERENCES `parceiro` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `chk_hpc_evento_nao_vazio` CHECK (((`parceiro_anterior_id` is not null) or (`parceiro_novo_id` is not null))),
  CONSTRAINT `chk_hpc_parceiro_diferente` CHECK (((`parceiro_anterior_id` is null) or (`parceiro_novo_id` is null) or (`parceiro_anterior_id` <> `parceiro_novo_id`))),
  CONSTRAINT `chk_hpc_tipo_vinculo` CHECK ((`tipo_vinculo` in (_latin1'RESPONSAVEL',_latin1'IMPLANTACAO')))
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

-- Dump completed on 2026-12-17 15:05:26

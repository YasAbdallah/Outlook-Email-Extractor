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
-- Table structure for table `pac`
--

DROP TABLE IF EXISTS `pac`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pac` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `id_chamado` bigint unsigned NOT NULL,
  `equipamento_defeito` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `modelo_equipamento` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `defeito` text COLLATE utf8mb4_unicode_ci,
  `numero_serie` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status_codigo` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `observacao` text COLLATE utf8mb4_unicode_ci,
  `data_abertura_pac` date DEFAULT NULL,
  `data_envio_codigo_autorizacao` date DEFAULT NULL,
  `solicitante` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `codigo_adm` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `codigo_postagem` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `codigo_rastreio` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `prazo_postagem` date DEFAULT NULL,
  `data_validade_postagem` date DEFAULT NULL,
  `data_postagem_parceiro` date DEFAULT NULL,
  `remetente_nome` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remetente_cpf` varchar(14) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remetente_rg` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remetente_cnpj` varchar(18) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remetente_endereco` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remetente_cep` varchar(9) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `destinatario_nome` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `destinatario_endereco` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `destinatario_cep` varchar(9) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pac_chamado` (`id_chamado`),
  KEY `idx_pac_status` (`status_codigo`),
  KEY `idx_pac_numero_serie` (`numero_serie`),
  KEY `idx_pac_codigo_rastreio` (`codigo_rastreio`),
  CONSTRAINT `fk_pac_chamado` FOREIGN KEY (`id_chamado`) REFERENCES `chamados` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_pac_status` FOREIGN KEY (`status_codigo`) REFERENCES `status_pac` (`codigo`) ON DELETE RESTRICT ON UPDATE CASCADE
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

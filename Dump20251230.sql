-- MySQL dump 10.13  Distrib 8.0.43, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: siniestros_scisp
-- ------------------------------------------------------
-- Server version	8.0.43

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
-- Table structure for table `agendaemergencia`
--

DROP TABLE IF EXISTS `agendaemergencia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `agendaemergencia` (
  `idAgendaEmergencia` int NOT NULL AUTO_INCREMENT,
  `IdEstado` int NOT NULL,
  `IdMunicipio` int NOT NULL,
  `IdTipoServicio` varchar(3) NOT NULL,
  `Nombre` varchar(45) NOT NULL,
  `Telefono1` varchar(10) DEFAULT NULL,
  `Telefono2` varchar(10) DEFAULT NULL,
  `Detalle` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`idAgendaEmergencia`),
  KEY `FkTpoEmergencia_idx` (`IdTipoServicio`),
  KEY `FkIdEstadoAgenda_idx` (`IdEstado`),
  KEY `FkIdMunicipioAgenda_idx` (`IdMunicipio`),
  CONSTRAINT `FkIdEstadoAgenda` FOREIGN KEY (`IdEstado`) REFERENCES `estados` (`IdEstado`),
  CONSTRAINT `FkIdMunicipioAgenda` FOREIGN KEY (`IdMunicipio`) REFERENCES `municipios` (`idMunicipios`),
  CONSTRAINT `FkTpoEmergencia` FOREIGN KEY (`IdTipoServicio`) REFERENCES `tiposervicioemergencia` (`idTipoServicioEmergencia`)
) ENGINE=InnoDB AUTO_INCREMENT=231 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `boletin`
--

DROP TABLE IF EXISTS `boletin`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `boletin` (
  `idBoletin` int NOT NULL AUTO_INCREMENT,
  `IdSiniestro` int NOT NULL,
  `Boletin` varchar(455) COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `RutaFoto` varchar(100) COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  PRIMARY KEY (`idBoletin`),
  KEY `FkBoletin_idx` (`IdSiniestro`),
  CONSTRAINT `FkBoletin` FOREIGN KEY (`IdSiniestro`) REFERENCES `scisp`.`siniestros` (`IdSiniestro`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `cargo`
--

DROP TABLE IF EXISTS `cargo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cargo` (
  `idCargo` varchar(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `Cargo` varchar(45) NOT NULL,
  PRIMARY KEY (`idCargo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `estados`
--

DROP TABLE IF EXISTS `estados`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `estados` (
  `IdEstado` int NOT NULL,
  `Estado` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`IdEstado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `horariosucursal`
--

DROP TABLE IF EXISTS `horariosucursal`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `horariosucursal` (
  `idHorarioSucursal` int NOT NULL AUTO_INCREMENT,
  `idcentro` varchar(4) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `HorarioPublico` varchar(110) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `HorarioInterno` varchar(110) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `Detalle` varchar(110) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  PRIMARY KEY (`idHorarioSucursal`),
  KEY `FkHorario_idx` (`idcentro`),
  CONSTRAINT `FkHorario` FOREIGN KEY (`idcentro`) REFERENCES `sucursales` (`IdCentro`)
) ENGINE=InnoDB AUTO_INCREMENT=507 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `implicados`
--

DROP TABLE IF EXISTS `implicados`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `implicados` (
  `idImplicados` int NOT NULL,
  `IdSiniestros` int NOT NULL,
  `IdSexo` varchar(1) COLLATE utf8mb4_spanish2_ci NOT NULL,
  `IdRangoEdad` int NOT NULL,
  `Detalle` varchar(255) COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  PRIMARY KEY (`idImplicados`),
  KEY `FkIdSexo_idx` (`IdSexo`),
  KEY `FkIdRangoEdad_idx` (`IdRangoEdad`),
  KEY `FkIdImplicados_idx` (`IdSiniestros`),
  CONSTRAINT `FkIdImplicados` FOREIGN KEY (`IdSiniestros`) REFERENCES `siniestros` (`IdSiniestro`),
  CONSTRAINT `FkIdRangoEdad` FOREIGN KEY (`IdRangoEdad`) REFERENCES `rangoedad` (`idRangoEdad`),
  CONSTRAINT `FkIdSexo` FOREIGN KEY (`IdSexo`) REFERENCES `sexo` (`idSexo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `municipios`
--

DROP TABLE IF EXISTS `municipios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `municipios` (
  `idMunicipios` int NOT NULL,
  `Municipio` varchar(50) COLLATE utf8mb4_spanish2_ci NOT NULL,
  PRIMARY KEY (`idMunicipios`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `nivelusuarios`
--

DROP TABLE IF EXISTS `nivelusuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nivelusuarios` (
  `IdNivelUsuario` int NOT NULL,
  `NivelUsuario` varchar(20) NOT NULL,
  PRIMARY KEY (`IdNivelUsuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `personaloperaciones`
--

DROP TABLE IF EXISTS `personaloperaciones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `personaloperaciones` (
  `idPersonalOperaciones` int unsigned NOT NULL AUTO_INCREMENT,
  `Nombre` varchar(45) NOT NULL,
  `Telefono` varchar(10) NOT NULL,
  `Correo` varchar(45) NOT NULL,
  `IdCargo` varchar(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `Detalle` varchar(110) DEFAULT NULL,
  `Estatus` tinyint NOT NULL,
  PRIMARY KEY (`idPersonalOperaciones`),
  KEY `FkCargo_idx` (`IdCargo`),
  CONSTRAINT `FkCargo` FOREIGN KEY (`IdCargo`) REFERENCES `cargo` (`idCargo`)
) ENGINE=InnoDB AUTO_INCREMENT=875 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `personalsucursales`
--

DROP TABLE IF EXISTS `personalsucursales`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `personalsucursales` (
  `idPersonalSucursales` int unsigned NOT NULL AUTO_INCREMENT,
  `IdCentro` varchar(4) NOT NULL,
  `IdPersonalOperaciones` int unsigned NOT NULL,
  PRIMARY KEY (`idPersonalSucursales`),
  KEY `FkPersonalSucursal_idx` (`IdCentro`),
  KEY `FkPersonalOperaciones_idx` (`IdPersonalOperaciones`),
  CONSTRAINT `FkPersonalOperaciones` FOREIGN KEY (`IdPersonalOperaciones`) REFERENCES `personaloperaciones` (`idPersonalOperaciones`),
  CONSTRAINT `FkPersonalSucursal` FOREIGN KEY (`IdCentro`) REFERENCES `sucursales` (`IdCentro`)
) ENGINE=InnoDB AUTO_INCREMENT=2390 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `rangoedad`
--

DROP TABLE IF EXISTS `rangoedad`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rangoedad` (
  `idRangoEdad` int NOT NULL,
  `RangoEdad` varchar(45) COLLATE utf8mb4_spanish2_ci NOT NULL,
  PRIMARY KEY (`idRangoEdad`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sexo`
--

DROP TABLE IF EXISTS `sexo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sexo` (
  `idSexo` varchar(1) COLLATE utf8mb4_spanish2_ci NOT NULL,
  `Sexo` varchar(15) COLLATE utf8mb4_spanish2_ci NOT NULL,
  PRIMARY KEY (`idSexo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `siniestros`
--

DROP TABLE IF EXISTS `siniestros`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `siniestros` (
  `IdSiniestro` int NOT NULL AUTO_INCREMENT,
  `IdCentro` varchar(4) NOT NULL,
  `Fecha` date NOT NULL,
  `Hora` time NOT NULL,
  `IdTipoCuenta` int NOT NULL,
  `Frustrado` tinyint NOT NULL,
  `IdRealizo` int NOT NULL,
  `contemplar` tinyint NOT NULL,
  `Finalizado` tinyint NOT NULL,
  `Detalle` varchar(455) NOT NULL,
  PRIMARY KEY (`IdSiniestro`),
  KEY `FkIdTipoCuenta_idx` (`IdTipoCuenta`),
  KEY `FkIdCentroSiniestro_idx` (`IdCentro`),
  KEY `siniestros_ibfk_1` (`IdRealizo`),
  KEY `FkIdSiniestroEstado_idx` (`Finalizado`),
  KEY `FkIdSiniestroEstadoasd_idx` (`Finalizado`),
  CONSTRAINT `FkIdCentroSiniestro` FOREIGN KEY (`IdCentro`) REFERENCES `sucursales` (`IdCentro`),
  CONSTRAINT `FkIdTipoCuenta` FOREIGN KEY (`IdTipoCuenta`) REFERENCES `tiposiniestro` (`idTipoSiniestro`),
  CONSTRAINT `siniestros_ibfk_1` FOREIGN KEY (`IdRealizo`) REFERENCES `usuarios` (`IdUsuarios`)
) ENGINE=InnoDB AUTO_INCREMENT=53 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `siniestrosdetalles`
--

DROP TABLE IF EXISTS `siniestrosdetalles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `siniestrosdetalles` (
  `idSiniestrosDetelles` int NOT NULL AUTO_INCREMENT,
  `IdSiniestros` int NOT NULL,
  `IdTipoPerdida` int NOT NULL,
  `Monto` float NOT NULL,
  `Recuperado` tinyint NOT NULL,
  `Detalles` varchar(255) COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  PRIMARY KEY (`idSiniestrosDetelles`),
  KEY `FkIdSiniestrosDetalle_idx` (`IdSiniestros`),
  KEY `FkIdTipoPerdida_idx` (`IdTipoPerdida`),
  CONSTRAINT `FkIdSiniestrosDetalle` FOREIGN KEY (`IdSiniestros`) REFERENCES `siniestros` (`IdSiniestro`),
  CONSTRAINT `FkIdTipoPerdida` FOREIGN KEY (`IdTipoPerdida`) REFERENCES `tipoperdida` (`idTipoPerdida`)
) ENGINE=InnoDB AUTO_INCREMENT=67 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `sucursales`
--

DROP TABLE IF EXISTS `sucursales`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sucursales` (
  `IdCentro` varchar(4) NOT NULL,
  `Sucursales` varchar(30) NOT NULL,
  `IdTipoSucursal` varchar(1) NOT NULL,
  `IdZona` int NOT NULL,
  `IdEstado` int NOT NULL,
  `Latitud` varchar(20) NOT NULL,
  `Longitud` varchar(20) NOT NULL,
  `IdMunicipio` int NOT NULL,
  `estado` tinyint NOT NULL,
  `Telefono` varchar(10) DEFAULT NULL,
  `ext` varchar(4) DEFAULT NULL,
  `Direccion` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`IdCentro`),
  KEY `FkIdZonas_idx` (`IdZona`),
  KEY `FkIdEstado_idx` (`IdEstado`),
  KEY `FkIdMunicipio_idx` (`IdMunicipio`),
  KEY `FkIdTipoSucursal_idx` (`IdTipoSucursal`),
  CONSTRAINT `FkdEstado` FOREIGN KEY (`IdEstado`) REFERENCES `estados` (`IdEstado`),
  CONSTRAINT `FkIdMunicipio` FOREIGN KEY (`IdMunicipio`) REFERENCES `municipios` (`idMunicipios`),
  CONSTRAINT `FkIdTipoSucursal` FOREIGN KEY (`IdTipoSucursal`) REFERENCES `tiposucursal` (`IdTipoSucursal`),
  CONSTRAINT `FkIdZonas` FOREIGN KEY (`IdZona`) REFERENCES `zonas` (`idZona`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tipoperdida`
--

DROP TABLE IF EXISTS `tipoperdida`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tipoperdida` (
  `idTipoPerdida` int NOT NULL AUTO_INCREMENT,
  `TipoPerdida` varchar(45) COLLATE utf8mb4_spanish2_ci NOT NULL,
  PRIMARY KEY (`idTipoPerdida`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tiposervicioemergencia`
--

DROP TABLE IF EXISTS `tiposervicioemergencia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tiposervicioemergencia` (
  `idTipoServicioEmergencia` varchar(3) NOT NULL,
  `TipoServicioEmergencia` varchar(45) NOT NULL,
  `Descripción` varchar(255) NOT NULL,
  PRIMARY KEY (`idTipoServicioEmergencia`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tiposiniestro`
--

DROP TABLE IF EXISTS `tiposiniestro`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tiposiniestro` (
  `idTipoSiniestro` int NOT NULL,
  `Cuenta` varchar(18) NOT NULL,
  PRIMARY KEY (`idTipoSiniestro`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tiposucursal`
--

DROP TABLE IF EXISTS `tiposucursal`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tiposucursal` (
  `IdTipoSucursal` varchar(1) NOT NULL,
  `TipoSucursal` varchar(16) NOT NULL,
  PRIMARY KEY (`IdTipoSucursal`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `IdUsuarios` int NOT NULL,
  `NombreUsuario` varchar(45) NOT NULL,
  `Contraseña` varchar(25) NOT NULL,
  `NivelUsuario` int NOT NULL,
  `Estatus` tinyint NOT NULL,
  PRIMARY KEY (`IdUsuarios`),
  KEY `IdNivelUsuario_idx` (`NivelUsuario`),
  CONSTRAINT `IdNivelUsuario` FOREIGN KEY (`NivelUsuario`) REFERENCES `nivelusuarios` (`IdNivelUsuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Temporary view structure for view `v_sucursales_mapa`
--

DROP TABLE IF EXISTS `v_sucursales_mapa`;
/*!50001 DROP VIEW IF EXISTS `v_sucursales_mapa`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_sucursales_mapa` AS SELECT 
 1 AS `IdCentro`,
 1 AS `Sucursales`,
 1 AS `IdTipoSucursal`,
 1 AS `IdZona`,
 1 AS `IdEstado`,
 1 AS `Latitud`,
 1 AS `Longitud`,
 1 AS `IdMunicipio`,
 1 AS `link_mymaps`,
 1 AS `link_maps`,
 1 AS `link_maps_api`,
 1 AS `link_directions`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vista_boletines`
--

DROP TABLE IF EXISTS `vista_boletines`;
/*!50001 DROP VIEW IF EXISTS `vista_boletines`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vista_boletines` AS SELECT 
 1 AS `IdSiniestro`,
 1 AS `uden`,
 1 AS `Fecha`,
 1 AS `Hora`,
 1 AS `detalle_siniestro`,
 1 AS `Frustrado`,
 1 AS `Contemplar`,
 1 AS `Finalizado`,
 1 AS `tipo_siniestro`,
 1 AS `sucursal`,
 1 AS `zona`,
 1 AS `descripcion_boletin`,
 1 AS `ruta_foto`,
 1 AS `usuario_registro`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vista_sucursales`
--

DROP TABLE IF EXISTS `vista_sucursales`;
/*!50001 DROP VIEW IF EXISTS `vista_sucursales`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vista_sucursales` AS SELECT 
 1 AS `IdCentro`,
 1 AS `Sucursales`,
 1 AS `TipoSucursal`,
 1 AS `Zona`,
 1 AS `Estado`,
 1 AS `EstadoActivo`,
 1 AS `Municipio`,
 1 AS `Telefono`,
 1 AS `Ext`,
 1 AS `Direccion`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vista_sucursaless`
--

DROP TABLE IF EXISTS `vista_sucursaless`;
/*!50001 DROP VIEW IF EXISTS `vista_sucursaless`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vista_sucursaless` AS SELECT 
 1 AS `IdCentro`,
 1 AS `Sucursales`,
 1 AS `TipoSucursal`,
 1 AS `Zona`,
 1 AS `Estado`,
 1 AS `EstadoActivo`,
 1 AS `Municipio`,
 1 AS `Telefono`,
 1 AS `Ext`,
 1 AS `Direccion`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `zonas`
--

DROP TABLE IF EXISTS `zonas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `zonas` (
  `idZona` int NOT NULL,
  `Zona` varchar(13) NOT NULL,
  PRIMARY KEY (`idZona`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping routines for database 'siniestros_scisp'
--

--
-- Final view structure for view `v_sucursales_mapa`
--

/*!50001 DROP VIEW IF EXISTS `v_sucursales_mapa`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_sucursales_mapa` AS select `sucursales`.`IdCentro` AS `IdCentro`,`sucursales`.`Sucursales` AS `Sucursales`,`sucursales`.`IdTipoSucursal` AS `IdTipoSucursal`,`sucursales`.`IdZona` AS `IdZona`,`sucursales`.`IdEstado` AS `IdEstado`,`sucursales`.`Latitud` AS `Latitud`,`sucursales`.`Longitud` AS `Longitud`,`sucursales`.`IdMunicipio` AS `IdMunicipio`,(case when ((`sucursales`.`Latitud` is not null) and (`sucursales`.`Longitud` is not null)) then concat('https://www.google.com/maps/d/u/1/viewer?mid=1H1el8CDjLB84JzDoNCjBxMIttWA','&ll=',cast(`sucursales`.`Latitud` as char charset utf8mb4),'%2C',cast(`sucursales`.`Longitud` as char charset utf8mb4),'&z=17') end) AS `link_mymaps`,(case when ((`sucursales`.`Latitud` is not null) and (`sucursales`.`Longitud` is not null)) then concat('https://www.google.com/maps?q=',cast(`sucursales`.`Latitud` as char charset utf8mb4),',',cast(`sucursales`.`Longitud` as char charset utf8mb4)) end) AS `link_maps`,(case when ((`sucursales`.`Latitud` is not null) and (`sucursales`.`Longitud` is not null)) then concat('https://www.google.com/maps/search/?api=1&query=',cast(`sucursales`.`Latitud` as char charset utf8mb4),'%2C',cast(`sucursales`.`Longitud` as char charset utf8mb4)) end) AS `link_maps_api`,(case when ((`sucursales`.`Latitud` is not null) and (`sucursales`.`Longitud` is not null)) then concat('https://www.google.com/maps/dir/?api=1&destination=',cast(`sucursales`.`Latitud` as char charset utf8mb4),'%2C',cast(`sucursales`.`Longitud` as char charset utf8mb4)) end) AS `link_directions` from `sucursales` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vista_boletines`
--

/*!50001 DROP VIEW IF EXISTS `vista_boletines`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vista_boletines` AS select `s`.`IdSiniestro` AS `IdSiniestro`,`s`.`IdCentro` AS `uden`,`s`.`Fecha` AS `Fecha`,`s`.`Hora` AS `Hora`,`s`.`Detalle` AS `detalle_siniestro`,`s`.`Frustrado` AS `Frustrado`,`s`.`contemplar` AS `Contemplar`,`s`.`Finalizado` AS `Finalizado`,`tc`.`Cuenta` AS `tipo_siniestro`,`c`.`Sucursales` AS `sucursal`,`z`.`Zona` AS `zona`,`b`.`Boletin` AS `descripcion_boletin`,`b`.`RutaFoto` AS `ruta_foto`,`u`.`NombreUsuario` AS `usuario_registro` from (((((`siniestros` `s` join `tiposiniestro` `tc` on((`s`.`IdTipoCuenta` = `tc`.`idTipoSiniestro`))) join `sucursales` `c` on((`s`.`IdCentro` = `c`.`IdCentro`))) left join `zonas` `z` on((`c`.`IdZona` = `z`.`idZona`))) left join `boletin` `b` on((`s`.`IdSiniestro` = `b`.`IdSiniestro`))) left join `usuarios` `u` on((`s`.`IdRealizo` = `u`.`IdUsuarios`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vista_sucursales`
--

/*!50001 DROP VIEW IF EXISTS `vista_sucursales`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vista_sucursales` AS select `s`.`IdCentro` AS `IdCentro`,`s`.`Sucursales` AS `Sucursales`,`ts`.`TipoSucursal` AS `TipoSucursal`,`z`.`Zona` AS `Zona`,`e`.`Estado` AS `Estado`,`s`.`estado` AS `EstadoActivo`,coalesce(`m`.`Municipio`,'N/A') AS `Municipio`,coalesce(nullif(trim(`s`.`Telefono`),''),'N/A') AS `Telefono`,coalesce(nullif(trim(`s`.`ext`),''),'N/A') AS `Ext`,coalesce(nullif(trim(`s`.`Direccion`),''),'N/A') AS `Direccion` from ((((`sucursales` `s` left join `tiposucursal` `ts` on((`s`.`IdTipoSucursal` = `ts`.`IdTipoSucursal`))) left join `zonas` `z` on((`s`.`IdZona` = `z`.`idZona`))) left join `estados` `e` on((`s`.`IdEstado` = `e`.`IdEstado`))) left join `municipios` `m` on((`s`.`IdMunicipio` = `m`.`idMunicipios`))) order by `s`.`Sucursales` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vista_sucursaless`
--

/*!50001 DROP VIEW IF EXISTS `vista_sucursaless`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `vista_sucursaless` AS select `s`.`IdCentro` AS `IdCentro`,`s`.`Sucursales` AS `Sucursales`,`ts`.`TipoSucursal` AS `TipoSucursal`,`z`.`Zona` AS `Zona`,`e`.`Estado` AS `Estado`,`s`.`estado` AS `EstadoActivo`,`m`.`Municipio` AS `Municipio`,coalesce(nullif(trim(`s`.`Telefono`),''),'N/A') AS `Telefono`,coalesce(nullif(trim(`s`.`ext`),''),'N/A') AS `Ext`,coalesce(nullif(trim(`s`.`Direccion`),''),'N/A') AS `Direccion` from ((((`sucursales` `s` left join `tiposucursal` `ts` on((`s`.`IdTipoSucursal` = `ts`.`IdTipoSucursal`))) left join `zonas` `z` on((`s`.`IdZona` = `z`.`idZona`))) left join `estados` `e` on((`s`.`IdEstado` = `e`.`IdEstado`))) left join `municipios` `m` on((`s`.`IdMunicipio` = `m`.`idMunicipios`))) order by `s`.`Sucursales` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-12-30 21:12:03

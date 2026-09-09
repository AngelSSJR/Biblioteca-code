// =============================================
// scripts/init-db.js — INICIALIZA LA BASE DE DATOS EN PRODUCCIÓN
// =============================================
//
// Aplica el esquema + datos semilla contenidos en
//   ../bibliotecaCode1.0/database/biblioteca_el_ferry.sql
// contra la base de datos configurada en las variables de entorno
// (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD).
//
// Se usa en proveedores MySQL externos (PlanetScale, Clever Cloud, etc.)
// donde NO se pueden ejecutar estas sentencias:
//   - CREATE DATABASE / USE        → el proveedor ya asigna la base
//   - CREATE USER / GRANT / FLUSH  → solo aplican al MySQL local
// Este script las elimina automáticamente.
//
// USO:
//   node scripts/init-db.js
//   node scripts/init-db.js --keep-create-db   # conserva CREATE DATABASE/USE
//
// En Render: después del primer deploy, abrir la pestaña "Shell" del
// Web Service y ejecutar: node scripts/init-db.js
// =============================================

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

const preserveCreateDb = process.argv.includes("--keep-create-db");

const sqlPath = path.resolve(
    __dirname,
    "..",
    "..",
    "bibliotecaCode1.0",
    "database",
    "biblioteca_el_ferry.sql"
);

// Elimina líneas de comentario (-- ...) y bloques /* ... */
function quitarComentarios(sql) {
    return sql
        .split("\n")
        .filter((linea) => {
            const limpia = linea.trim();
            if (limpia.startsWith("--")) return false;
            if (limpia.startsWith("/*") || limpia.startsWith("*") || limpia.endsWith("*/")) return false;
            return true;
        })
        .join("\n");
}

// Separa el SQL en sentencias individuales por ";" y las limpia
function separarSentencias(sql) {
    return sql
        .split(";")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
}

// Detecta sentencias no permitidas en proveedores externos
function esSentenciaLocal(sentencia) {
    const inicio = sentencia.toLowerCase();
    if (!preserveCreateDb) {
        if (/^create database/.test(inicio)) return true;
        if (/^use\s+/.test(inicio)) return true;
    }
    if (/^create user/.test(inicio)) return true;
    if (/^grant\s/.test(inicio)) return true;
    if (/^flush\s/.test(inicio)) return true;
    return false;
}

async function iniciar() {
    if (!fs.existsSync(sqlPath)) {
        console.error("No se encontró el archivo SQL:", sqlPath);
        process.exit(1);
    }

    const sql = fs.readFileSync(sqlPath, "utf8");
    const sentencias = separarSentencias(quitarComentarios(sql));
    const aEjecutar = sentencias.filter((s) => !esSentenciaLocal(s));

    const descartadas = sentencias.length - aEjecutar.length;
    console.log(`Total de sentencias: ${sentencias.length} (descartadas ${descartadas} locales)`);

    const conn = await mysql.createConnection({
        host: process.env.DB_HOST?.trim(),
        user: process.env.DB_USER?.trim(),
        password: process.env.DB_PASSWORD?.trim(),
        database: process.env.DB_NAME?.trim(),
        port: parseInt(process.env.DB_PORT) || 3306,
        multipleStatements: false,
    });

    try {
        // Elimina CUALQUIER tabla que exista en la base (incluidas las que
        // sobren de otros proyectos y que no estén en el dump). Con
        // FOREIGN_KEY_CHECKS=0 se evita que una FK bloqueé el borrado.
        const [tablas] = await conn.query(
            "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE'",
            [process.env.DB_NAME?.trim()]
        );
        if (tablas.length > 0) {
            const lista = tablas.map((t) => `\`${t.TABLE_NAME}\``).join(", ");
            await conn.query("SET FOREIGN_KEY_CHECKS = 0");
            await conn.query(`DROP TABLE IF EXISTS ${lista}`);
            await conn.query("SET FOREIGN_KEY_CHECKS = 1");
            console.log(`Tablas previas eliminadas: ${tablas.length}`);
        } else {
            console.log("Base vacía, no hay tablas que eliminar.");
        }

        for (const [i, sql] of aEjecutar.entries()) {
            const resumen = sql.replace(/\s+/g, " ").slice(0, 90);
            await conn.query(sql);
            console.log(`  ${i + 1}/${aEjecutar.length} OK -> ${resumen}`);
        }
        console.log("\nBase de datos inicializada correctamente.");
    } catch (error) {
        console.error("\nError en la sentencia pendiente. Detalle:");
        console.error(error.message);
        process.exitCode = 1;
    } finally {
        await conn.end();
    }
}

iniciar();
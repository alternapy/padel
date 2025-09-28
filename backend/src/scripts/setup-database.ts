import { pool } from '../config/db';
import fs from 'fs';
import path from 'path';

export const setupDatabase = async (): Promise<void> => {
  try {
    console.log('🔄 Configurando base de datos...');
    
    // Verificar conexión
    await pool.query('SELECT 1');
    console.log('✅ Conectado a la base de datos');
    
    // Verificar si hay tablas existentes
    const tablesCheck = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
    `);
    
    if (tablesCheck.rows.length > 0) {
      console.log('✅ Base de datos ya tiene tablas, verificando usuarios...');
      
      // Verificar si hay usuarios
      const usersCheck = await pool.query('SELECT COUNT(*) as count FROM users');
      const userCount = parseInt(usersCheck.rows[0].count);
      
      if (userCount === 0) {
        console.log('👥 No hay usuarios, creando usuarios por defecto...');
        await createDefaultUsers();
      } else {
        console.log(`✅ Base de datos configurada con ${userCount} usuarios`);
      }
      
      return;
    }
    
    console.log('📊 Base de datos vacía, ejecutando configuración completa...');
    
    // Ejecutar script de inicialización
    await executeInitScript();
    
    // Crear usuarios por defecto
    await createDefaultUsers();
    
    console.log('✅ Base de datos configurada exitosamente');
    
  } catch (error) {
    console.error('❌ Error configurando base de datos:', error);
    throw error;
  }
};

const executeInitScript = async (): Promise<void> => {
  const initScriptPath = path.join(__dirname, '../../../database/init.sql');
  
  if (!fs.existsSync(initScriptPath)) {
    throw new Error('No se encontró el archivo init.sql');
  }
  
  const initScript = fs.readFileSync(initScriptPath, 'utf8');
  
  // Dividir el script en comandos individuales
  const commands = initScript
    .split(';')
    .map(cmd => cmd.trim())
    .filter(cmd => cmd.length > 0 && !cmd.startsWith('--'));
  
  console.log(`📝 Ejecutando ${commands.length} comandos SQL...`);
  
  for (let i = 0; i < commands.length; i++) {
    const command = commands[i];
    if (command.trim()) {
      try {
        await pool.query(command);
        console.log(`✅ Comando ${i + 1}/${commands.length} ejecutado`);
      } catch (error: any) {
        // Ignorar errores de "ya existe" para tablas
        if (!error.message.includes('already exists')) {
          console.warn(`⚠️  Error en comando ${i + 1}: ${error.message}`);
        }
      }
    }
  }
};

const createDefaultUsers = async (): Promise<void> => {
  const bcrypt = require('bcryptjs');
  const adminPassword = await bcrypt.hash('admin123', 10);
  const editorPassword = await bcrypt.hash('admin123', 10);
  
  const users = [
    {
      email: 'admin@padel.com.py',
      username: 'admin',
      password_hash: adminPassword,
      first_name: 'Admin',
      last_name: 'Sistema',
      role: 'admin'
    },
    {
      email: 'editor@padel.com.py',
      username: 'editor',
      password_hash: editorPassword,
      first_name: 'Editor',
      last_name: 'Noticias',
      role: 'editor'
    }
  ];
  
  for (const user of users) {
    try {
      await pool.query(`
        INSERT INTO users (email, username, password_hash, first_name, last_name, role)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (email) DO UPDATE SET
          password_hash = EXCLUDED.password_hash,
          first_name = EXCLUDED.first_name,
          last_name = EXCLUDED.last_name,
          role = EXCLUDED.role
      `, [user.email, user.username, user.password_hash, user.first_name, user.last_name, user.role]);
      
      console.log(`✅ Usuario ${user.email} configurado`);
    } catch (error) {
      console.warn(`⚠️  Error creando usuario ${user.email}:`, error);
    }
  }
};

export default setupDatabase;

import { DataTypes } from 'sequelize';
import sequelize from '../config/bd.js';

const LogAcceso = sequelize.define(
  'LogAcceso',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    usuarioEmail: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    ip: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    evento: {
      type: DataTypes.ENUM(
        'REGISTRO_OK',
        'LOGIN_OK',
        'LOGIN_FAIL',
        'CUENTA_BLOQUEADA',
        'RECUPERAR_SOLICITADO',
        'PASSWORD_RESET_OK',
        'LOGOUT'
      ),
      allowNull: false,
    },
    navegador: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
  },
  {
    tableName: 'logs_acceso',
    timestamps: true,
    updatedAt: false,
  }
);

export default LogAcceso;
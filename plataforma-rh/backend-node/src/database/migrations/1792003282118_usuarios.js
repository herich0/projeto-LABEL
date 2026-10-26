export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable('usuarios', {
    id: 'id',
    nome: { type: 'varchar(100)', notNull: true },
    email: { type: 'varchar(100)', notNull: true, unique: true },
    senha_hash: { type: 'varchar(255)', notNull: true },
    criado_em: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp'),
    },
  });
};

export const down = (pgm) => {
  pgm.dropTable('usuarios');
};
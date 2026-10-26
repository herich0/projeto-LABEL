export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable('cursos', {
    id: 'id',
    titulo: { type: 'varchar(255)', notNull: true },
    descricao: { type: 'text' },
    carga_horaria: { type: 'integer' },
    link_acesso: { type: 'varchar(500)' },
    plataforma: { type: 'varchar(100)' },
    atualizado_em: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp'),
    },
  });
};

export const down = (pgm) => {
  pgm.dropTable('cursos');
};
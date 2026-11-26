INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES
    ('Administrador Reis', 'admin@reisdosimportados.com', 'c6127aed75c462894f95f58728e31cb5:13351acdb1d986d8152a3ed1300975ccf0a9220b2dfd45560b48eadb79b2114df51991e330d3ae07f755640ea49c0ce0a419cc5cc6d53b097bc59dea8d6006be', 'ADMIN'),
    ('Cliente Demonstração', 'cliente@teste.com', '5d7df5b39f02774b328424e7327d96b0:339df2f36f36a3076e3f75c1be4a79c9b6c9e95b82202f1e0ecbdd72f6404c7b455ee30eb86c6deddea42d3e22881bbb2bf4d650553f58eefb9aa24630669b8e', 'CLIENTE');

INSERT INTO categorias (nome) VALUES
    ('Perfume'),
    ('Body Splash'),
    ('Skincare'),
    ('Cabelo');

INSERT INTO produtos (nome, categoria_id, preco, estoque, estoque_minimo, imagem) VALUES
    ('Kit L''Oréal Professionnel, Shampoo e Condicionador 1,5L', (SELECT id FROM categorias WHERE nome = 'Cabelo'), 399.90, 3, 2, 'imagens/shampooecondicionador.jpeg'),
    ('Perfume Ameerati 100ml', (SELECT id FROM categorias WHERE nome = 'Perfume'), 160.00, 2, 2, 'imagens/ameerati.jpeg'),
    ('La Voie Eau Parfum 100ml Maison Alhambra', (SELECT id FROM categorias WHERE nome = 'Perfume'), 190.00, 0, 2, 'imagens/lavoie.jpeg'),
    ('Kit Body Splash e hidratante Victoria''s Secret Vevelt Petals', (SELECT id FROM categorias WHERE nome = 'Body Splash'), 160.00, 5, 2, 'imagens/body-splash-vevelt.jpeg'),
    ('Kit Body Splash e hidratante Victoria''s Secret Bare Vanilla', (SELECT id FROM categorias WHERE nome = 'Body Splash'), 160.00, 6, 2, 'imagens/body-splash-vanilla.jpeg'),
    ('Perfume Calvin Klein 100ml', (SELECT id FROM categorias WHERE nome = 'Perfume'), 290.00, 3, 2, 'imagens/calvin-klein.jpeg'),
    ('Creme Facial de colágeno medicube', (SELECT id FROM categorias WHERE nome = 'Skincare'), 160.90, 5, 2, 'imagens/medicube.jpeg'),
    ('Kit Sebastian Professional Penetraitt Shampoo e Condicionador 1L', (SELECT id FROM categorias WHERE nome = 'Cabelo'), 430.00, 5, 2, 'imagens/sebastian.jpeg');

INSERT INTO movimentacoes_estoque (produto_id, usuario_id, tipo, quantidade, saldo_anterior, saldo_resultante, motivo)
SELECT p.id, u.id, 'ENTRADA', p.estoque, 0, p.estoque, 'Estoque inicial'
FROM produtos p
CROSS JOIN usuarios u
WHERE u.email = 'admin@reisdosimportados.com'
  AND p.estoque > 0;

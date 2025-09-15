// tests/UserService.test.js
const UserService = require('../src/services/UserService');
const UserModel = require('../src/models/UserModel');
const { hash, compare } = require('../src/utils/hash');
const jwt = require('jsonwebtoken');

jest.mock('../src/models/UserModel');
jest.mock('jsonwebtoken');
jest.mock('../src/utils/hash');

describe('UserService (minimal)', () => {
    beforeAll(() => {
        process.env.JWT_SECRET = 'test-secret';
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    const mockUser = {
        id: 1,
        name: 'João',
        email: 'joao@example.com',
        password: 'hashedSenha123',
        permission: 'user',
        created_at: new Date(),
        updated_at: new Date(),
    };

    // REGISTER
    it('deve registrar um novo usuário com sucesso', async () => {
        UserModel.findByEmail.mockResolvedValue(null);
        hash.mockResolvedValue('hashedSenha123');
        // O create do model retorna o registro inserido (com password),
        // o service devolve sem o campo password
        UserModel.create.mockResolvedValue({ ...mockUser });

        const userData = {
            name: 'João',
            email: 'joao@example.com',
            password: 'senha123',
        };

        const response = await UserService.register(userData);

        expect(response).toHaveProperty('message', 'User registered successfully');
        expect(UserModel.create).toHaveBeenCalledWith(
            expect.objectContaining({
                name: 'João',
                email: 'joao@example.com',
                password: 'hashedSenha123',
                permission: 'user',
            })
        );
        // não deve expor a senha no retorno
        expect(response.user).not.toHaveProperty('password');
        expect(response.user).toMatchObject({
            id: 1,
            name: 'João',
            email: 'joao@example.com',
            permission: 'user',
        });
    });

    it('deve lançar erro se o email já estiver cadastrado', async () => {
        UserModel.findByEmail.mockResolvedValue(mockUser);

        const userData = {
            name: 'João',
            email: 'joao@example.com',
            password: 'senha123',
        };

        await expect(UserService.register(userData)).rejects.toThrow('Email already registered');
    });

    // LOGIN
    it('deve fazer login com sucesso e retornar token', async () => {
        UserModel.findByEmail.mockResolvedValue(mockUser);
        compare.mockResolvedValue(true);
        jwt.sign.mockReturnValue('fake-jwt-token');

        const response = await UserService.login('joao@example.com', 'senha123');

        expect(response).toEqual({ token: 'fake-jwt-token' });
        // no modelo mínimo não atualizamos last_login
        expect(UserModel.update).not.toHaveBeenCalled();
        // payload do token essencial
        expect(jwt.sign).toHaveBeenCalledWith(
            expect.objectContaining({
                id: mockUser.id,
                name: mockUser.name,
                email: mockUser.email,
                permission: mockUser.permission,
            }),
            'test-secret',
            { expiresIn: '1d' }
        );
    });

    it('deve lançar erro se usuário não for encontrado no login', async () => {
        UserModel.findByEmail.mockResolvedValue(null);

        await expect(UserService.login('email@naoexiste.com', '123')).rejects.toThrow('User not found');
    });

    it('deve lançar erro se senha for inválida no login', async () => {
        UserModel.findByEmail.mockResolvedValue(mockUser);
        compare.mockResolvedValue(false);

        await expect(UserService.login('joao@example.com', 'senhaerrada')).rejects.toThrow('Invalid password');
    });

    // FIND ALL
    it('deve retornar todos os usuários sem o campo password', async () => {
        UserModel.findAll.mockResolvedValue([mockUser]);

        const users = await UserService.findAll();

        expect(users).toEqual([
            {
                id: mockUser.id,
                name: mockUser.name,
                email: mockUser.email,
                permission: mockUser.permission,
                created_at: mockUser.created_at,
                updated_at: mockUser.updated_at,
            },
        ]);
        expect(users[0]).not.toHaveProperty('password');
    });

    // FIND BY ID
    it('deve retornar um usuário pelo ID sem o campo password', async () => {
        UserModel.findById.mockResolvedValue(mockUser);

        const user = await UserService.findById(1);
        expect(user).toEqual({
            id: mockUser.id,
            name: mockUser.name,
            email: mockUser.email,
            permission: mockUser.permission,
            created_at: mockUser.created_at,
            updated_at: mockUser.updated_at,
        });
        expect(user).not.toHaveProperty('password');
    });

    it('deve lançar erro se o usuário por ID não for encontrado', async () => {
        UserModel.findById.mockResolvedValue(null);

        await expect(UserService.findById(999)).rejects.toThrow('User not found');
    });

    // UPDATE
    it('deve atualizar um usuário com sucesso (com troca de senha)', async () => {
        UserModel.findById.mockResolvedValue(mockUser);
        hash.mockResolvedValue('hashedNovaSenha');
        UserModel.update.mockResolvedValue();

        const updatedData = {
            name: 'João Atualizado',
            password: 'novaSenha',
            permission: 'admin',
        };

        const response = await UserService.update(1, updatedData);

        expect(response).toEqual({ message: 'User updated successfully' });
        expect(UserModel.update).toHaveBeenCalledWith(
            1,
            expect.objectContaining({
                name: 'João Atualizado',
                permission: 'admin',
                password: 'hashedNovaSenha', // <- no service novo o campo é "password"
            })
        );
    });

    it('deve lançar erro ao atualizar um usuário inexistente', async () => {
        UserModel.findById.mockResolvedValue(null);

        await expect(UserService.update(999, {})).rejects.toThrow('User not found');
    });

    // DELETE
    it('deve deletar um usuário com sucesso', async () => {
        UserModel.findById.mockResolvedValue(mockUser);
        UserModel.delete.mockResolvedValue();

        const response = await UserService.delete(1);
        expect(response).toEqual({ message: 'User deleted successfully' });
    });

    it('deve lançar erro ao deletar um usuário inexistente', async () => {
        UserModel.findById.mockResolvedValue(null);

        await expect(UserService.delete(999)).rejects.toThrow('User not found');
    });
});

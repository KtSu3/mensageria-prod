// tests/MessageService.test.js
const Service = require('../src/services/MessageService');
const Model = require('../src/models/MessageModel');

jest.mock('../src/models/MessageModel');

describe('MessageService', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    const mockMessage = {
        id: 1,
        uuid: '123e4567-e89b-12d3-a456-426614174000',
        account_id: 'school-001',
        responsible_id: 'parent-abc',
        sender_type: 'institution',
        subject: 'Aviso de reunião',
        body: 'Senhores pais, haverá reunião amanhã às 19h.',
        attachments: null,
        meta: null,
        reply_to_id: null,
        channel: 'app',
        status: 'sent',
        is_read: 0,
        read_at: null,
        sent_at: new Date(),
        created_at: new Date(),
        updated_at: new Date()
    };

    it('deve criar uma mensagem com sucesso', async () => {
        Model.create.mockResolvedValue(mockMessage);

        const result = await Service.create(mockMessage);

        expect(result).toEqual({
            message: 'Data created successfully',
            data: mockMessage
        });
        expect(Model.create).toHaveBeenCalledWith(mockMessage);
    });

    it('deve listar todas as mensagens', async () => {
        Model.findAll.mockResolvedValue([mockMessage]);

        const result = await Service.findAll();
        expect(result).toEqual([mockMessage]);
    });

    it('deve retornar uma mensagem por ID', async () => {
        Model.findById.mockResolvedValue(mockMessage);

        const result = await Service.findById(1);
        expect(result).toEqual(mockMessage);
    });

    it('deve lançar erro ao buscar mensagem inexistente', async () => {
        Model.findById.mockResolvedValue(null);

        await expect(Service.findById(999)).rejects.toThrow('Data not found');
    });

    it('deve atualizar uma mensagem com sucesso', async () => {
        Model.findById.mockResolvedValue(mockMessage);
        Model.update.mockResolvedValue();

        const result = await Service.update(1, { subject: 'Aviso alterado' });

        expect(result).toEqual({ message: 'Data updated successfully' });
        expect(Model.update).toHaveBeenCalledWith(1, { subject: 'Aviso alterado' });
    });

    it('deve lançar erro ao atualizar mensagem inexistente', async () => {
        Model.findById.mockResolvedValue(null);

        await expect(Service.update(999, {})).rejects.toThrow('Data not found');
    });

    it('deve deletar uma mensagem com sucesso', async () => {
        Model.findById.mockResolvedValue(mockMessage);
        Model.delete.mockResolvedValue();

        const result = await Service.delete(1);
        expect(result).toEqual({ message: 'Data deleted successfully' });
        expect(Model.delete).toHaveBeenCalledWith(1);
    });

    it('deve lançar erro ao deletar mensagem inexistente', async () => {
        Model.findById.mockResolvedValue(null);

        await expect(Service.delete(999)).rejects.toThrow('Data not found');
    });
});

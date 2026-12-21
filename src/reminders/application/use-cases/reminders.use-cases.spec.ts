import { AppointmentsToRemindPort } from '../../domain/ports/appointments-to-remind.port';
import { NotificationsServicePort } from '../../domain/ports/notifications-service.port';
import { BATCH_SIZE } from '../constants/generate-reminders.use-case.constants';
import { GenerateRemindersUseCase } from './generate-reminders.use-case';
import { ManageRemindersUseCase } from './manage-reminders.use-case';

describe('GenerateRemindersUseCase', () => {
  it('sends the candidates in batches and adds up the results', async () => {
    const candidates = Array.from({ length: BATCH_SIZE + 1 }, (_, i) => ({ appointmentId: `CIT-${i}` }));
    const origin = { candidates: jest.fn().mockResolvedValue(candidates) } as unknown as AppointmentsToRemindPort;
    const generate = jest.fn().mockResolvedValueOnce({ created: 400, updated: 100 }).mockResolvedValueOnce({ skippedBySent: 1 });
    const result = await new GenerateRemindersUseCase(origin, { generate } as unknown as NotificationsServicePort).execute({ centerId: 'CEN-01', date: '2026-12-17' });
    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate.mock.calls[1][1]).toHaveLength(1);
    expect(result).toEqual({ centerId: 'CEN-01', date: '2026-12-17', candidates: BATCH_SIZE + 1, created: 400, updated: 100, skippedBySent: 1 });
  });

  it('does not call the notifications service without candidates', async () => {
    const origin = { candidates: jest.fn().mockResolvedValue([]) } as unknown as AppointmentsToRemindPort;
    const generate = jest.fn();
    const result = await new GenerateRemindersUseCase(origin, { generate } as unknown as NotificationsServicePort).execute({ centerId: 'CEN-01', date: '2026-12-17' });
    expect(generate).not.toHaveBeenCalled();
    expect(result).toMatchObject({ candidates: 0, created: 0 });
  });
});

describe('ManageRemindersUseCase', () => {
  it('lists and sends through the notifications service', async () => {
    const notifications = { list: jest.fn().mockResolvedValue({ items: [] }), send: jest.fn().mockResolvedValue({ id: 4 }) } as unknown as NotificationsServicePort;
    const useCase = new ManageRemindersUseCase(notifications);
    expect(await useCase.list({ centerId: 'CEN-01', date: '2026-12-17', search: 'x' })).toEqual({ items: [] });
    expect(await useCase.send(4)).toEqual({ id: 4 });
  });
});

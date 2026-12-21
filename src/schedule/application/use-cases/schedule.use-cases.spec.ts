import { SchedulingServicePort } from '../../domain/ports/scheduling-service.port';
import { ChangeAppointmentStatusUseCase } from './change-appointment-status.use-case';
import { GetScheduleUseCase } from './get-schedule.use-case';

const query = { date: '2026-12-16', centerId: 'CEN-01' };

describe('GetScheduleUseCase', () => {
  it('adds the active open slots to the day schedule', async () => {
    const schedule = {
      dailySchedule: jest.fn().mockResolvedValue({ appointments: [] }),
      openSlots: jest.fn().mockResolvedValue([{ id: 1, active: true }, { id: 2, active: false }]),
    } as unknown as SchedulingServicePort;
    expect(await new GetScheduleUseCase(schedule).execute(query)).toEqual({ appointments: [], openSlots: [{ id: 1, active: true }], warnings: [] });
  });

  it('still answers when the slots fail, with a warning', async () => {
    const schedule = {
      dailySchedule: jest.fn().mockResolvedValue({ appointments: [] }),
      openSlots: jest.fn().mockRejectedValue(new Error('caído')),
    } as unknown as SchedulingServicePort;
    const result = await new GetScheduleUseCase(schedule).execute(query);
    expect(result.openSlots).toBeNull();
    expect(result.warnings).toHaveLength(1);
  });

  it('fails when the day schedule fails', async () => {
    const schedule = {
      dailySchedule: jest.fn().mockRejectedValue(new Error('caído')),
      openSlots: jest.fn().mockResolvedValue([]),
    } as unknown as SchedulingServicePort;
    await expect(new GetScheduleUseCase(schedule).execute(query)).rejects.toThrow('caído');
  });
});

describe('ChangeAppointmentStatusUseCase', () => {
  it('forwards only the new status', async () => {
    const changeStatus = jest.fn().mockResolvedValue({ id: 'CIT-1' });
    const result = await new ChangeAppointmentStatusUseCase({ changeStatus } as unknown as SchedulingServicePort).execute('CIT-1', { status: 'cancelled' } as any);
    expect(changeStatus).toHaveBeenCalledWith('CIT-1', { status: 'cancelled' });
    expect(result).toEqual({ id: 'CIT-1' });
  });
});

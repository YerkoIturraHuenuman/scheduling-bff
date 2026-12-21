import { ChangeEvent } from '../../application/dto/change-event';
import { InMemoryEventBus } from './in-memory-event-bus';

const event = (centerId: string): ChangeEvent => ({
  id: centerId,
  type: 'slot.offered',
  centerId,
  actor: { id: 'USR-01', name: 'Camila' },
  at: '2026-12-16T12:00:00',
  data: {},
});

describe('InMemoryEventBus', () => {
  it('delivers each event only to the subscribers of its center', () => {
    const bus = new InMemoryEventBus();
    const received: string[] = [];
    bus.stream('CEN-01').subscribe((e) => received.push(e.id));
    bus.publish(event('CEN-01'));
    bus.publish(event('CEN-02'));
    expect(received).toEqual(['CEN-01']);
  });
});

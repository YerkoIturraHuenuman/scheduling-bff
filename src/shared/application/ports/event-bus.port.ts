import { Observable } from 'rxjs';
import { ChangeEvent } from '../dto/change-event';

export abstract class EventBusPort {
  abstract publish(event: ChangeEvent): void;
  abstract stream(centerId: string): Observable<ChangeEvent>;
}

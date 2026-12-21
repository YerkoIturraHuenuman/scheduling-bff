import { TokenPort } from '@/shared/application/ports/token.port';
import { SessionNoLongerValidError } from '../../domain/errors/session-errors';
import { UsersDirectoryPort } from '../../domain/ports/users-directory.port';
import { CreateSessionUseCase } from './create-session.use-case';
import { ListLoginUsersUseCase } from './list-login-users.use-case';
import { RefreshSessionUseCase } from './refresh-session.use-case';

const camila = { id: 'USR-01', name: 'Camila Rojas', role: 'secretary', centerId: 'CEN-01', extra: 'x' };
const tokens = { sign: jest.fn().mockReturnValue({ token: 'jwt', expiresIn: 1800 }) } as unknown as TokenPort;

describe('auth use cases', () => {
  it('creates a session with the verified user', async () => {
    const directory = { verifyAccessCode: jest.fn().mockResolvedValue(camila) } as unknown as UsersDirectoryPort;
    const session = await new CreateSessionUseCase(directory, tokens).execute('USR-01', '123456');
    expect(directory.verifyAccessCode).toHaveBeenCalledWith('USR-01', '123456');
    expect(tokens.sign).toHaveBeenCalledWith({ sub: 'USR-01', name: 'Camila Rojas', role: 'secretary', centerId: 'CEN-01' });
    expect(session).toEqual({ token: 'jwt', expiresIn: 1800, user: { id: 'USR-01', name: 'Camila Rojas', role: 'secretary', centerId: 'CEN-01' } });
  });

  it('lists only the public fields of the users', async () => {
    const directory = { users: jest.fn().mockResolvedValue([camila]) } as unknown as UsersDirectoryPort;
    expect(await new ListLoginUsersUseCase(directory).execute()).toEqual([{ id: 'USR-01', name: 'Camila Rojas', role: 'secretary', centerId: 'CEN-01' }]);
  });

  it('refreshes the session of a user who still exists', async () => {
    const directory = { users: jest.fn().mockResolvedValue([camila]) } as unknown as UsersDirectoryPort;
    const useCase = new RefreshSessionUseCase(directory, tokens);
    expect((await useCase.execute({ sub: 'USR-01', name: 'x', role: 'secretary', centerId: 'CEN-01' })).token).toBe('jwt');
    await expect(useCase.execute({ sub: 'USR-99', name: 'x', role: 'secretary', centerId: 'CEN-01' })).rejects.toBeInstanceOf(SessionNoLongerValidError);
  });
});

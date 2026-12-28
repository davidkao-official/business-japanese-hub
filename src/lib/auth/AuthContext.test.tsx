import { act, render, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '@business-japanese-hub/platform-auth';
import type {
  AuthClient,
  SessionUser,
  SignUpResult,
} from '@business-japanese-hub/platform-auth';

function createMockAuthClient(initialSession: SessionUser | null) {
  const listeners: Array<(user: SessionUser | null) => void> = [];
  const authClient: AuthClient = {
    getSession: vi.fn().mockResolvedValue(initialSession),
    signInWithPassword: vi.fn().mockResolvedValue({
      user: { id: 'u-1', email: 'reader@example.com' },
    }),
    signUpWithPassword: vi.fn().mockResolvedValue({
      user: { id: 'u-1', email: 'reader@example.com' },
      signedIn: true,
    }),
    signOut: vi.fn().mockResolvedValue(undefined),
    onAuthStateChange: vi.fn((listener) => {
      listeners.push(listener);
      return () => {};
    }),
  };
  return { authClient, listeners };
}

function renderAuth(authClient: AuthClient) {
  return renderHook(() => useAuth(), {
    wrapper: ({ children }) => <AuthProvider authClient={authClient}>{children}</AuthProvider>,
  });
}

/** Auth client whose `getSession` resolution can be deferred past auth events. */
function createDeferredAuthClient() {
  let resolveSession!: (user: SessionUser | null) => void;
  const listeners: Array<(user: SessionUser | null) => void> = [];
  const authClient: AuthClient = {
    getSession: vi.fn(
      () =>
        new Promise<SessionUser | null>((resolve) => {
          resolveSession = resolve;
        }),
    ),
    signInWithPassword: vi.fn().mockResolvedValue({
      user: { id: 'u-1', email: 'reader@example.com' },
    }),
    signUpWithPassword: vi.fn().mockResolvedValue({
      user: { id: 'u-1', email: 'reader@example.com' },
      signedIn: true,
    }),
    signOut: vi.fn(),
    onAuthStateChange: vi.fn((listener) => {
      listeners.push(listener);
      return () => {};
    }),
  };
  return {
    authClient,
    listeners,
    resolveSession: (user: SessionUser | null) => resolveSession(user),
  };
}

describe('AuthProvider', () => {
  it('restores the persisted session on mount', async () => {
    const { authClient } = createMockAuthClient({ id: 'u-1', email: 'reader@example.com' });
    const { result } = renderAuth(authClient);

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(authClient.getSession).toHaveBeenCalledOnce();
    expect(result.current.user).toEqual({ id: 'u-1', email: 'reader@example.com' });
  });

  it('starts signed-out when there is no persisted session', async () => {
    const { authClient } = createMockAuthClient(null);
    const { result } = renderAuth(authClient);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
  });

  it('signs in with email/password and exposes the user', async () => {
    const { authClient } = createMockAuthClient(null);
    const { result } = renderAuth(authClient);

    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.signIn('reader@example.com', 'secret');
    });

    expect(authClient.signInWithPassword).toHaveBeenCalledWith({
      email: 'reader@example.com',
      password: 'secret',
    });
    expect(result.current.user).toEqual({ id: 'u-1', email: 'reader@example.com' });
  });

  it('exposes a newly created account only when sign-up established a session', async () => {
    const { authClient } = createMockAuthClient(null);
    const { result } = renderAuth(authClient);
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.signUp('new@example.com', 'new-password');
    });

    expect(result.current.user).toEqual({ id: 'u-1', email: 'reader@example.com' });
  });

  it('does not claim authentication while email confirmation is pending', async () => {
    const { authClient } = createMockAuthClient(null);
    vi.mocked(authClient.signUpWithPassword).mockResolvedValue({
      user: { id: 'u-new', email: 'new@example.com' },
      signedIn: false,
    });
    const { result } = renderAuth(authClient);
    await waitFor(() => expect(result.current.loading).toBe(false));

    let signUpResult: SignUpResult | undefined;
    await act(async () => {
      signUpResult = await result.current.signUp('new@example.com', 'new-password');
    });

    expect(signUpResult).toEqual({
      user: { id: 'u-new', email: 'new@example.com' },
      signedIn: false,
    });
    expect(result.current.user).toBeNull();
  });

  it('signs out and clears the user', async () => {
    const { authClient } = createMockAuthClient({ id: 'u-1', email: 'reader@example.com' });
    const { result } = renderAuth(authClient);

    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.signOut();
    });

    expect(authClient.signOut).toHaveBeenCalledOnce();
    expect(result.current.user).toBeNull();
  });

  it('reacts to auth state change events (e.g. another tab signs in)', async () => {
    const { authClient, listeners } = createMockAuthClient(null);
    const { result } = renderAuth(authClient);

    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => {
      listeners[0]?.({ id: 'u-2', email: 'other@example.com' });
    });

    expect(result.current.user).toEqual({ id: 'u-2', email: 'other@example.com' });
  });

  it('keeps the same user object when an event repeats the current session', async () => {
    const session = { id: 'u-1', email: 'reader@example.com', sessionId: 's-1' };
    const { authClient, listeners } = createMockAuthClient(session);
    const { result } = renderAuth(authClient);
    await waitFor(() => expect(result.current.user).toEqual(session));
    const { user, sessionVersion } = result.current;

    act(() => listeners.forEach((listener) => listener({ ...session })));
    expect(result.current.user).toBe(user);
    expect(result.current.sessionVersion).toBe(sessionVersion);

    act(() => listeners.forEach((listener) => listener({ ...session, email: 'new@example.com' })));
    expect(result.current.user?.email).toBe('new@example.com');
    expect(result.current.sessionVersion).toBe(sessionVersion);

    act(() => listeners.forEach((listener) => listener({ ...session, sessionId: 's-2' })));
    expect(result.current.sessionVersion).toBe(sessionVersion + 1);
  });

  it('does not let a delayed session restore overwrite a newer sign-in event', async () => {
    // Regression: an auth-state event that fires before the async getSession
    // resolves must win over the (stale) restored session.
    const { authClient, listeners, resolveSession } = createDeferredAuthClient();
    const { result } = renderAuth(authClient);

    // A newer sign-in arrives while session restore is still in flight.
    act(() => {
      listeners[0]?.({ id: 'u-2', email: 'other@example.com' });
    });
    expect(result.current.user).toEqual({ id: 'u-2', email: 'other@example.com' });

    // The stale, delayed restore then resolves with no session.
    await act(async () => {
      resolveSession(null);
    });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.user).toEqual({ id: 'u-2', email: 'other@example.com' });
  });

  it('does not let a delayed session restore resurrect a signed-out user', async () => {
    // Regression: a sign-out event that fires before getSession resolves must
    // not be clobbered by the stale persisted session.
    const { authClient, listeners, resolveSession } = createDeferredAuthClient();
    const { result } = renderAuth(authClient);

    act(() => {
      listeners[0]?.(null);
    });
    expect(result.current.user).toBeNull();

    await act(async () => {
      resolveSession({ id: 'u-1', email: 'reader@example.com' });
    });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.user).toBeNull();
  });

  it('does not let a delayed session restore clobber a sign-in that raced it', async () => {
    // Regression: a user-initiated sign-in (even without an onAuthStateChange
    // emission from the adapter) must not be overwritten by the stale restore.
    const { authClient, resolveSession } = createDeferredAuthClient();
    const { result } = renderAuth(authClient);

    await act(async () => {
      await result.current.signIn('reader@example.com', 'secret');
    });
    expect(result.current.user).toEqual({ id: 'u-1', email: 'reader@example.com' });

    // The delayed restore then resolves with no session.
    await act(async () => {
      resolveSession(null);
    });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.user).toEqual({ id: 'u-1', email: 'reader@example.com' });
  });

  it('does not crash when session restore fails; degrades to signed-out', async () => {
    const authClient: AuthClient = {
      getSession: vi.fn().mockRejectedValue(new Error('network down')),
      signInWithPassword: vi.fn(),
      signUpWithPassword: vi.fn(),
      signOut: vi.fn(),
      onAuthStateChange: vi.fn(() => () => {}),
    };
    const { result } = renderAuth(authClient);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
  });
});

describe('useAuth', () => {
  it('throws when used outside an AuthProvider', () => {
    // useAuth throws during render; rendering outside the provider surfaces it.
    function Probe() {
      useAuth();
      return null;
    }

    expect(() => render(<Probe />)).toThrow(/must be used within an <AuthProvider>/);
  });
});

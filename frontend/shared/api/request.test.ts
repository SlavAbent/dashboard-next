import {
  request,
  requestJson,
  setCalendarProjectItems,
} from '@/shared/api/request';

describe('request helpers', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    setCalendarProjectItems([]);
    window.history.replaceState({}, '', '/');
  });

  it('routes calendar task changes to the task project', async () => {
    window.history.replaceState({}, '', '/calendar');
    setCalendarProjectItems([
      ['task-1', 'project-1'],
      ['folder-1', 'project-1'],
    ]);
    global.fetch = jest.fn().mockResolvedValue({ ok: true });
    await request('/api/v1/board/tasks/task-1', {
      method: 'PATCH',
      body: JSON.stringify({ taskFolderId: 'folder-1' }),
      errorMessage: 'Failed',
    });
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/v1/projects/project-1/board/tasks/task-1',
      expect.objectContaining({ method: 'PATCH' })
    );
  });

  it('rejects moving a calendar task to another project', async () => {
    window.history.replaceState({}, '', '/calendar');
    setCalendarProjectItems([
      ['task-1', 'project-1'],
      ['folder-2', 'project-2'],
    ]);
    global.fetch = jest.fn();
    await expect(
      request('/api/v1/board/tasks/task-1', {
        method: 'PATCH',
        body: JSON.stringify({ taskFolderId: 'folder-2' }),
        errorMessage: 'Failed',
      })
    ).rejects.toThrow('Cannot move a task between projects');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('sends board changes to the project in the current URL', async () => {
    window.history.replaceState({}, '', '/projects/project-1/tasks');
    global.fetch = jest.fn().mockResolvedValue({ ok: true });
    await request('/api/v1/board/folders/folder-1', {
      method: 'DELETE',
      errorMessage: 'Failed',
    });
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/v1/projects/project-1/board/folders/folder-1',
      { method: 'DELETE' }
    );
  });

  it('returns parsed JSON for a successful response', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'task-1' }),
    });

    await expect(
      requestJson<{ id: string }>('/api/tasks', {
        errorMessage: 'Failed request',
      })
    ).resolves.toEqual({ id: 'task-1' });
  });

  it('uses a custom error mapper for an unsuccessful response', async () => {
    const response = { ok: false, status: 409 } as Response;
    global.fetch = jest.fn().mockResolvedValue(response);

    await expect(
      request('/api/tasks', {
        errorMessage: 'Failed request',
        mapError: () => new Error('Conflict'),
      })
    ).rejects.toThrow('Conflict');
  });
});

import { Midi } from '@openchart/midi';

import { type ProjectService } from '../project';

type IProjectService = ProjectService;

export function mockProjectService(): IProjectService {
  const mockMidi = new Midi();
  return {
    data: { tracks: [] },
    midi: mockMidi,
  } as unknown as IProjectService;
}

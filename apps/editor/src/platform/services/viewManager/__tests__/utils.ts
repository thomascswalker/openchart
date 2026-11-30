import { mockProjectService } from '../../__mock__/project.mock';
import { ViewManagerService } from '../viewManager';

export function makeViewManagerService() {
  const projectService = mockProjectService();
  return new ViewManagerService(projectService);
}

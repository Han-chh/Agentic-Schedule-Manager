import { PlannerService } from "../../../packages/domain/src/services/planner-service";
import { PlannerRepository } from "../../../packages/database/src/planner-repository";
import { getDatabase } from "../../../packages/database/src/schema";
import { UpdateService } from "./update-service";

let singletonService: PlannerService | null = null;
let singletonUpdateService: UpdateService | null = null;

export function getPlannerService(): PlannerService {
  if (singletonService) {
    return singletonService;
  }

  singletonService = new PlannerService(new PlannerRepository(getDatabase()));
  return singletonService;
}

export function getUpdateService(): UpdateService {
  if (singletonUpdateService) {
    return singletonUpdateService;
  }

  singletonUpdateService = new UpdateService(getPlannerService());
  return singletonUpdateService;
}

export function resetPlannerServiceSingleton(): void {
  singletonService = null;
  singletonUpdateService = null;
}

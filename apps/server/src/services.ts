import { PlannerService } from "../../../packages/domain/src/services/planner-service";
import { PlannerRepository } from "../../../packages/database/src/planner-repository";
import { getDatabase } from "../../../packages/database/src/schema";

let singletonService: PlannerService | null = null;

export function getPlannerService(): PlannerService {
  if (singletonService) {
    return singletonService;
  }

  singletonService = new PlannerService(new PlannerRepository(getDatabase()));
  return singletonService;
}

export function resetPlannerServiceSingleton(): void {
  singletonService = null;
}

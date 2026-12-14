import { WorkflowEntrypoint, WorkflowStep, WorkflowEvent } from "cloudflare:workers";
import type { AppEnv } from "../lib/env";

/**
 * Workflow Runtime for Cloudflare Workflows
 * Handles CAP-005 (Sales & Service) and CAP-006 (Owner Approval) workflows
 */
export interface WorkflowParams {
  type: "sales" | "service" | "approval";
  entityId: string;
  payload: Record<string, any>;
}

export class WorkflowRuntime extends WorkflowEntrypoint<AppEnv["Bindings"], WorkflowParams> {
  async run(event: Readonly<WorkflowEvent<WorkflowParams>>, step: WorkflowStep): Promise<void> {
    const params = event.payload;
    
    switch (params.type) {
      case "sales":
        await this.runSalesWorkflow(params.entityId, params.payload, step);
        break;
      case "service":
        await this.runServiceWorkflow(params.entityId, params.payload, step);
        break;
      case "approval":
        await this.runApprovalWorkflow(params.entityId, params.payload, step);
        break;
    }
  }

  private async runSalesWorkflow(entityId: string, payload: Record<string, any>, step: WorkflowStep): Promise<void> {
    // Step 1: Create lead
    await step.do("create_lead", async () => {
      console.log(`Creating lead for ${entityId}`);
      return { leadId: entityId };
    });

    // Step 2: Owner approval gate
    const approval = await step.do("owner_approval", async () => {
      // Wait for owner approval (could be external signal)
      // Simulate approval for now
      return { approved: true, reason: "" };
    });

    if (!approval.approved) {
      await step.do("reject", async () => {
        console.log(`Sales workflow rejected: ${approval.reason || "unknown"}`);
      });
      return;
    }

    // Step 3: Create contract
    await step.do("create_contract", async () => {
      console.log(`Creating contract for ${entityId}`);
      return { contractId: `contract-${entityId}` };
    });

    // Step 4: Complete
    await step.do("complete", async () => {
      console.log(`Sales workflow completed for ${entityId}`);
    });
  }

  private async runServiceWorkflow(entityId: string, payload: Record<string, any>, step: WorkflowStep): Promise<void> {
    // Step 1: Create service request
    await step.do("create_request", async () => {
      console.log(`Creating service request ${entityId}`);
    });

    // Step 2: Assign vendor
    await step.do("assign_vendor", async () => {
      console.log(`Assigning vendor for ${entityId}`);
    });

    // Step 3: Dispatch
    await step.do("dispatch", async () => {
      console.log(`Dispatching for ${entityId}`);
    });

    // Step 4: Complete
    await step.do("complete", async () => {
      console.log(`Service workflow completed for ${entityId}`);
    });
  }

  private async runApprovalWorkflow(entityId: string, payload: Record<string, any>, step: WorkflowStep): Promise<void> {
    // Multi-stage approval chain
    const stages = payload.approvalStages || ["owner", "manager"];

    for (const stage of stages) {
      await step.do(`approval_${stage}`, async () => {
        console.log(`Waiting for ${stage} approval for ${entityId}`);
        return { approved: true, stage };
      });
    }

    await step.do("complete", async () => {
      console.log(`Approval workflow completed for ${entityId}`);
    });
  }
}

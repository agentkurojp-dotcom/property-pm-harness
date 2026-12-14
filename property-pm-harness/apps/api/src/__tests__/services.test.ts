import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('Services', () => {
  it('should export tenant inquiry service', async () => {
    const { TenantInquiryService } = await import('../services/tenant_inquiry_service');
    expect(TenantInquiryService).toBeDefined();
    expect(typeof TenantInquiryService.createInquiry).toBe('function');
    expect(typeof TenantInquiryService.getInquiry).toBe('function');
    expect(typeof TenantInquiryService.listInquiries).toBe('function');
    expect(typeof TenantInquiryService.updateInquiry).toBe('function');
    expect(typeof TenantInquiryService.resolveInquiry).toBe('function');
    expect(typeof TenantInquiryService.assignInquiry).toBe('function');
  });

  it('should export equipment flag service', async () => {
    const { EquipmentFlagService } = await import('../services/equipment_flag_service');
    expect(EquipmentFlagService).toBeDefined();
    expect(typeof EquipmentFlagService.createFlag).toBe('function');
    expect(typeof EquipmentFlagService.getFlag).toBe('function');
    expect(typeof EquipmentFlagService.listFlags).toBe('function');
    expect(typeof EquipmentFlagService.updateFlag).toBe('function');
    expect(typeof EquipmentFlagService.assignVendor).toBe('function');
    expect(typeof EquipmentFlagService.completeFlag).toBe('function');
  });

  it('should export audit log service', async () => {
    const { AuditLogService } = await import('../services/audit_log_service');
    expect(AuditLogService).toBeDefined();
    expect(typeof AuditLogService.log).toBe('function');
    expect(typeof AuditLogService.getLogs).toBe('function');
    expect(typeof AuditLogService.getResourceTrail).toBe('function');
  });

  it('should export bifrost client', async () => {
    const { BifrostClient, createBifrostClient } = await import('../services/bifrost_client');
    expect(BifrostClient).toBeDefined();
    expect(createBifrostClient).toBeDefined();
  });
});

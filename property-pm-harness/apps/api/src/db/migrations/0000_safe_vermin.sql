CREATE TABLE `dispatches` (
	`id` text PRIMARY KEY NOT NULL,
	`flag_id` text,
	`vendor_id` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`quote` real,
	`timestamp` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`flag_id`) REFERENCES `flags`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `dispatches_flag_id_idx` ON `dispatches` (`flag_id`);--> statement-breakpoint
CREATE INDEX `dispatches_vendor_id_idx` ON `dispatches` (`vendor_id`);--> statement-breakpoint
CREATE INDEX `dispatches_status_idx` ON `dispatches` (`status`);--> statement-breakpoint
CREATE INDEX `dispatches_timestamp_idx` ON `dispatches` (`timestamp`);--> statement-breakpoint
CREATE TABLE `flags` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`property_id` text,
	`room` text,
	`tenant_id` text,
	`vendor_id` text,
	`assignee_id` text,
	`status` text DEFAULT 'open' NOT NULL,
	`priority` text DEFAULT 'normal' NOT NULL,
	`timestamp` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`source` text DEFAULT 'portal' NOT NULL,
	`note` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`assignee_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `flags_property_id_idx` ON `flags` (`property_id`);--> statement-breakpoint
CREATE INDEX `flags_tenant_id_idx` ON `flags` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `flags_vendor_id_idx` ON `flags` (`vendor_id`);--> statement-breakpoint
CREATE INDEX `flags_assignee_id_idx` ON `flags` (`assignee_id`);--> statement-breakpoint
CREATE INDEX `flags_status_idx` ON `flags` (`status`);--> statement-breakpoint
CREATE INDEX `flags_priority_idx` ON `flags` (`priority`);--> statement-breakpoint
CREATE INDEX `flags_type_idx` ON `flags` (`type`);--> statement-breakpoint
CREATE INDEX `flags_timestamp_idx` ON `flags` (`timestamp`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`role` text DEFAULT 'staff' NOT NULL,
	`area` text,
	`lang` text DEFAULT 'ja',
	`avatar_url` text,
	`password_hash` text,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE INDEX `users_email_idx` ON `users` (`email`);--> statement-breakpoint
CREATE INDEX `users_role_idx` ON `users` (`role`);--> statement-breakpoint
CREATE INDEX `users_area_idx` ON `users` (`area`);--> statement-breakpoint
CREATE TABLE `owners` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`name` text NOT NULL,
	`type` text DEFAULT 'individual' NOT NULL,
	`country` text DEFAULT '日本',
	`contact` text,
	`phone` text,
	`line` text,
	`tax_id` text,
	`payment_method` text,
	`wht_required` integer DEFAULT false NOT NULL,
	`note` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `owners_user_id_idx` ON `owners` (`user_id`);--> statement-breakpoint
CREATE INDEX `owners_type_idx` ON `owners` (`type`);--> statement-breakpoint
CREATE TABLE `properties` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`short_name` text,
	`owner_id` text NOT NULL,
	`rooms` integer DEFAULT 1 NOT NULL,
	`address` text NOT NULL,
	`area` text,
	`status` text DEFAULT 'active' NOT NULL,
	`rent_sum` real DEFAULT 0 NOT NULL,
	`contract_type` text,
	`note` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `owners`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `properties_owner_id_idx` ON `properties` (`owner_id`);--> statement-breakpoint
CREATE INDEX `properties_status_idx` ON `properties` (`status`);--> statement-breakpoint
CREATE INDEX `properties_area_idx` ON `properties` (`area`);--> statement-breakpoint
CREATE TABLE `tenants` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text DEFAULT 'individual' NOT NULL,
	`corporation` text,
	`nationality` text DEFAULT '日本',
	`language` text DEFAULT 'ja',
	`line_id` text,
	`phone` text,
	`move_status` text DEFAULT 'current' NOT NULL,
	`next_move` text,
	`note` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `tenants_name_idx` ON `tenants` (`name`);--> statement-breakpoint
CREATE INDEX `tenants_type_idx` ON `tenants` (`type`);--> statement-breakpoint
CREATE INDEX `tenants_move_status_idx` ON `tenants` (`move_status`);--> statement-breakpoint
CREATE TABLE `tenancies` (
	`id` text PRIMARY KEY NOT NULL,
	`tenant_id` text NOT NULL,
	`property_id` text NOT NULL,
	`room` text NOT NULL,
	`rent` real NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text,
	`bill_split` real DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `tenancies_tenant_id_idx` ON `tenancies` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `tenancies_property_id_idx` ON `tenancies` (`property_id`);--> statement-breakpoint
CREATE INDEX `tenancies_status_idx` ON `tenancies` (`status`);--> statement-breakpoint
CREATE INDEX `tenancies_room_idx` ON `tenancies` (`room`);--> statement-breakpoint
CREATE TABLE `vendors` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`trade` text NOT NULL,
	`area` text,
	`assigned_condo` text,
	`phone` text,
	`rating` real DEFAULT 0,
	`note` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `vendors_trade_idx` ON `vendors` (`trade`);--> statement-breakpoint
CREATE INDEX `vendors_area_idx` ON `vendors` (`area`);--> statement-breakpoint
CREATE INDEX `vendors_assigned_condo_idx` ON `vendors` (`assigned_condo`);--> statement-breakpoint
CREATE TABLE `slips` (
	`id` text PRIMARY KEY NOT NULL,
	`tenant_id` text NOT NULL,
	`property_id` text NOT NULL,
	`room` text NOT NULL,
	`billing_month` text NOT NULL,
	`expected_amount` real NOT NULL,
	`method` text NOT NULL,
	`paid_amount` real DEFAULT 0 NOT NULL,
	`payer_name` text,
	`ref_code` text,
	`slip_verification` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`ai_analysis` text,
	`chat_history` text,
	`tawi_status` text,
	`tawi_note` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `slips_tenant_id_idx` ON `slips` (`tenant_id`);--> statement-breakpoint
CREATE INDEX `slips_property_id_idx` ON `slips` (`property_id`);--> statement-breakpoint
CREATE INDEX `slips_room_idx` ON `slips` (`room`);--> statement-breakpoint
CREATE INDEX `slips_billing_month_idx` ON `slips` (`billing_month`);--> statement-breakpoint
CREATE INDEX `slips_status_idx` ON `slips` (`status`);
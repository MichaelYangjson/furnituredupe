CREATE TABLE `furniture_compliance_event` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`subject` text NOT NULL,
	`actor` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_furniture_compliance_kind_time` ON `furniture_compliance_event` (`kind`,`created_at`);
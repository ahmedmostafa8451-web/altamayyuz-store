CREATE TABLE `productOverrides` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`title` varchar(255),
	`priceHalalas` int,
	`compareAtHalalas` int,
	`description` text,
	`category` varchar(120),
	`visible` boolean,
	`discountEndsAt` varchar(10),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `productOverrides_id` PRIMARY KEY(`id`),
	CONSTRAINT `productOverrides_productId_unique` UNIQUE(`productId`)
);
INSERT INTO `productOverrides` (`productId`, `title`) SELECT `productId`, `title` FROM `productTitleOverrides`
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`);

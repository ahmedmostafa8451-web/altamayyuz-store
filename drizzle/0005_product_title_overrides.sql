CREATE TABLE `productTitleOverrides` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `productTitleOverrides_id` PRIMARY KEY(`id`),
	CONSTRAINT `productTitleOverrides_productId_unique` UNIQUE(`productId`)
);

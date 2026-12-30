CREATE TABLE `productFiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`fileName` varchar(255) NOT NULL,
	`fileKey` varchar(512) NOT NULL,
	`mimeType` varchar(120) NOT NULL,
	`fileSize` int NOT NULL,
	`previewText` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `productFiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `productFiles_productId_unique` UNIQUE(`productId`),
	CONSTRAINT `productFiles_fileKey_unique` UNIQUE(`fileKey`)
);

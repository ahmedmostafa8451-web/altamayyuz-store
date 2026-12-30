ALTER TABLE `productFiles` ADD `kind` enum('word','pdf') DEFAULT 'word' NOT NULL;
ALTER TABLE `productFiles` DROP INDEX `productFiles_productId_unique`;
CREATE UNIQUE INDEX `productFiles_product_kind` ON `productFiles` (`productId`,`kind`);

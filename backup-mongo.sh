#!/bin/bash

# Cấu hình thư mục và Google Drive folder ID
BACKUP_DIR="/root/crm/backup/mongodb"
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
BACKUP_FILE="mongodb_backup_$TIMESTAMP.tar.gz"
GDRIVE_FOLDER_ID="120fQBirInLwWO0MBuEekxGBvB8ZEGsO-"
BACKUP_PATH="/root/crm/backup/$BACKUP_FILE"

# Xóa thư mục backup cũ nếu tồn tại
rm -rf $BACKUP_DIR
mkdir -p $BACKUP_DIR

# Chạy mongodump để backup dữ liệu
docker exec crm-mongodb-1 mongodump --out /data/backup

# Copy dữ liệu từ container ra ngoài host
docker cp crm-mongodb-1:/data/backup/. $BACKUP_DIR

# Nén thư mục backup thành file .tar.gz
tar -czf "$BACKUP_PATH" -C "/root/crm/backup" mongodb

# Xóa thư mục sau khi nén
rm -rf $BACKUP_DIR

echo "MongoDB backup completed and archived as $BACKUP_FILE at: $(date)"

# Cấu hình rclone để dùng service account
export RCLONE_CONFIG_CRM_TYPE="drive"
export RCLONE_CONFIG_CRM_SERVICE_ACCOUNT_FILE="/root/crm/rclone-backup.json"

# Upload file backup lên Google Drive
rclone copy "$BACKUP_PATH" crm: --drive-root-folder-id=$GDRIVE_FOLDER_ID --progress
echo "Backup uploaded to Google Drive successfully."

# Xóa file nén trên máy sau khi upload
rm -f "$BACKUP_PATH"
echo "Deleted local backup file: $BACKUP_FILE"

# Xóa các backup cũ trên Google Drive, chỉ giữ lại 5 file gần nhất
OLD_BACKUPS=$(rclone lsf crm: --drive-root-folder-id=$GDRIVE_FOLDER_ID | grep 'mongodb_backup_' | sort -r | tail -n +6)

for FILE in $OLD_BACKUPS; do
    rclone delete "crm:$FILE" --drive-root-folder-id=$GDRIVE_FOLDER_ID
    echo "Deleted old backup: $FILE"
done

echo "Cleanup completed. Keeping only the last 5 backups."

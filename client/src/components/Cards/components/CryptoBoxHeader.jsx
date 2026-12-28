import React from "react";
import { CardHeader, CardTitle } from "reactstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLock, faLockOpen, faCloudDownloadAlt, faSave } from "@fortawesome/free-solid-svg-icons";

const StatusBadge = ({ status }) => {
    if (status === "active") return <span className="badge bg-primary">đang hoạt động</span>;
    if (status === "complete") return <span className="badge bg-success">hoàn thành</span>;
    if (status === "lock") return <span className="badge bg-danger">bị khóa</span>;
    if (status === "draft") return <span className="badge bg-secondary">nháp</span>;
    return null;
};

const BoxHeader = ({ status, loading, isMobile, onLock, onGetInfo, onSave }) => {
    return (
        <CardHeader>
            <CardTitle>
                Thông tin box giao - &nbsp;
                <StatusBadge status={status} />
            </CardTitle>
            <div className="btn-actions-pane-right">
                <button className={status !== "lock" ? "btn btn-danger me-1" : "btn btn-success me-1"} disabled={loading} onClick={onLock}>
                    <FontAwesomeIcon icon={status !== "lock" ? faLock : faLockOpen} /> {!isMobile && (status !== "lock" ? "Khóa box" : "Mở khóa")}
                </button>
                <button className="btn btn-warning me-1" disabled={loading} onClick={onGetInfo}>
                    <FontAwesomeIcon icon={faCloudDownloadAlt} /> {!isMobile && (loading ? "Đang update ..." : "Update user info")}
                </button>
                <button className="btn btn-primary me-1" onClick={onSave} disabled={loading}>
                    <FontAwesomeIcon icon={faSave} /> {!isMobile && (loading ? "Đang lưu ..." : "Lưu thông tin")}
                </button>
            </div>
        </CardHeader>
    );
};

export default BoxHeader;

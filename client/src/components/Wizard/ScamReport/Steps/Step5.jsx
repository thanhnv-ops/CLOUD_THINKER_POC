import React, { Fragment, Component } from "react";
import { FormGroup, Label, Input, Button, Badge, Alert } from "reactstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faUpload, faFile } from "@fortawesome/free-solid-svg-icons";

export default class Step5 extends Component {
    handleFileUpload = async e => {
        const files = Array.from(e.target.files);
        const { formData, updateFormData } = this.props;

        if (files.length === 0) return;

        // Store actual File objects with preview info
        const uploadedFiles = files.map(file => ({
            file: file, // Store the actual File object
            fileName: file.name,
            mimeType: file.type,
            url: URL.createObjectURL(file), // Temporary URL for preview
            size: file.size,
        }));

        updateFormData("files", [...formData.files, ...uploadedFiles]);

        // Reset input
        e.target.value = "";
    };

    removeFile = index => {
        const { formData, updateFormData } = this.props;
        const newFiles = formData.files.filter((_, i) => i !== index);
        updateFormData("files", newFiles);
    };

    formatFileSize = bytes => {
        if (bytes === 0) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
    };

    getTotalFileSize = () => {
        const { formData } = this.props;
        return formData.files.reduce((total, fileObj) => total + fileObj.size, 0);
    };

    render() {
        const { formData, updateFormData } = this.props;
        const totalSize = this.getTotalFileSize();
        const maxSize = 20 * 1024 * 1024; // 20MB

        return (
            <Fragment>
                <div className="form-wizard-content">
                    <h5 className="mb-4">Bằng chứng & Mô tả</h5>

                    <FormGroup>
                        <Label for="evidenceFiles">Tải lên bằng chứng</Label>
                        <div className="custom-file">
                            <Input
                                type="file"
                                className="custom-file-input"
                                id="evidenceFiles"
                                multiple
                                accept="image/*,video/*,.pdf,.doc,.docx"
                                onChange={this.handleFileUpload}
                            />
                            <Label className="custom-file-label" for="evidenceFiles">
                                <FontAwesomeIcon icon={faUpload} /> Chọn file...
                            </Label>
                        </div>
                        <small className="text-muted d-block mt-2">Hỗ trợ: Ảnh, Video, PDF, Word. Tổng dung lượng tối đa: 20MB</small>
                        {totalSize > 0 && (
                            <small className={`d-block mt-1 ${totalSize > maxSize ? "text-danger" : "text-info"}`}>
                                Tổng dung lượng: {this.formatFileSize(totalSize)} / {this.formatFileSize(maxSize)}
                            </small>
                        )}
                    </FormGroup>

                    {totalSize > maxSize && (
                        <Alert color="danger">
                            Tổng dung lượng file vượt quá giới hạn cho phép (20MB). Vui lòng xóa bớt file hoặc chọn file có dung lượng nhỏ hơn.
                        </Alert>
                    )}

                    {formData.files.length > 0 && (
                        <div className="mb-4">
                            <Label className="fw-bold">Danh sách file đã tải lên:</Label>
                            <div className="border rounded p-3">
                                {formData.files.map((file, index) => (
                                    <div key={index} className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                                        <div className="d-flex align-items-center">
                                            <FontAwesomeIcon icon={faFile} className="me-2 text-primary" />
                                            <div>
                                                <div className="fw-bold">{file.fileName}</div>
                                                <small className="text-muted">
                                                    {this.formatFileSize(file.size)} - {file.mimeType}
                                                </small>
                                            </div>
                                        </div>
                                        <Button color="danger" size="sm" outline onClick={() => this.removeFile(index)}>
                                            <FontAwesomeIcon icon={faTimes} />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <FormGroup>
                        <Label for="scamNote">
                            Mô tả chi tiết hành vi lừa đảo <span className="text-danger">*</span>
                        </Label>
                        <Input
                            type="textarea"
                            name="note"
                            id="scamNote"
                            rows="6"
                            placeholder="Vui lòng mô tả chi tiết về hành vi lừa đảo, cách thức lừa đảo, thiệt hại, v.v... (tối thiểu 10 ký tự)"
                            value={formData.note}
                            onChange={e => updateFormData("note", e.target.value)}
                        />
                        {formData.note && formData.note.length < 10 && (
                            <small className="text-danger d-block mt-2">Vui lòng nhập tối thiểu 10 ký tự</small>
                        )}
                        <small className="text-muted d-block mt-2">Càng chi tiết càng giúp chúng tôi xử lý nhanh hơn</small>
                    </FormGroup>
                </div>
            </Fragment>
        );
    }
}

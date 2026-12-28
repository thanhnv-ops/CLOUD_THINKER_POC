import React, { Fragment, Component } from "react";
import { Row, Col, Card, CardBody, CardHeader, Button, Badge, Alert } from "reactstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheckCircle, faExclamationTriangle, faFile } from "@fortawesome/free-solid-svg-icons";

export default class Step6 extends Component {
    formatFileSize = bytes => {
        if (bytes === 0) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
    };

    renderReportTypeLabel = type => {
        const labels = {
            victim: "Tôi là nạn nhân",
            report_for_other: "Tôi báo cáo hộ",
            witness: "Tôi là người chứng kiến",
        };
        return labels[type] || type;
    };

    renderArrayField = (label, items, color = "info") => {
        if (!items || items.length === 0) return null;

        return (
            <div className="mb-3">
                <strong>{label}:</strong>
                <div className="mt-2 d-flex flex-wrap gap-2">
                    {items.map((item, index) => (
                        <Button key={index} color={color}>
                            {item}
                        </Button>
                    ))}
                </div>
            </div>
        );
    };

    validateForm = () => {
        const { formData } = this.props;
        const errors = [];

        if (!formData.reportType) {
            errors.push("Chưa chọn loại người báo cáo");
        }

        return errors;
    };

    handleSubmit = () => {
        const errors = this.validateForm();

        if (errors.length > 0) {
            alert("Vui lòng hoàn thiện các thông tin bắt buộc:\n" + errors.join("\n"));
            return;
        }

        this.props.onSubmit();
    };

    render() {
        const { formData } = this.props;
        const errors = this.validateForm();
        const isValid = errors.length === 0;

        return (
            <Fragment>
                <div className="form-wizard-content">
                    <div className="text-center mb-4">
                        <h4 className="mb-2">Xác nhận thông tin báo cáo</h4>
                        <p className="text-muted">Vui lòng kiểm tra kỹ thông tin trước khi gửi</p>
                    </div>

                    {!isValid && (
                        <Alert color="danger" className="mb-4">
                            <div className="d-flex align-items-start">
                                <FontAwesomeIcon icon={faExclamationTriangle} className="me-3 mt-1" size="lg" />
                                <div>
                                    <strong>Thiếu thông tin bắt buộc:</strong>
                                    <ul className="mb-0 mt-2">
                                        {errors.map((error, index) => (
                                            <li key={index}>{error}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </Alert>
                    )}

                    {isValid && (
                        <Alert color="success" className="mb-4">
                            <div className="d-flex align-items-center">
                                <FontAwesomeIcon icon={faCheckCircle} className="me-2" size="lg" />
                                <strong>Thông tin đã đầy đủ. Sẵn sàng gửi báo cáo!</strong>
                            </div>
                        </Alert>
                    )}

                    <Row>
                        <Col lg={6} md={12} sm={12}>
                            {/* Card 1: Thông tin người báo cáo */}
                            <Card className="mb-3 shadow-sm">
                                <CardHeader className="bg-primary text-white">
                                    <strong>
                                        <i className="pe-7s-user me-2"></i>Người báo cáo
                                    </strong>
                                </CardHeader>
                                <CardBody>
                                    <div className="mb-2">
                                        <small className="text-muted d-block mb-1">Loại người báo cáo</small>
                                        <Badge color="primary" className="px-3 py-2">
                                            {this.renderReportTypeLabel(formData.reportType)}
                                        </Badge>
                                    </div>
                                    {formData.reportType !== "victim" && formData.quote && (
                                        <div className="mt-3">
                                            <small className="text-muted d-block mb-2">Dẫn chứng/Lý do</small>
                                            <div className="p-3 bg-light border-start border-primary border-3 rounded">{formData.quote}</div>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>

                            {/* Card 2: Thông tin Scammer */}
                            <Card className="mb-3 shadow-sm">
                                <CardHeader className="bg-danger text-white">
                                    <strong>
                                        <i className="pe-7s-attention me-2"></i>Thông tin Scammer
                                    </strong>
                                </CardHeader>
                                <CardBody>
                                    {formData.name && (
                                        <div className="mb-3 pb-3 border-bottom">
                                            <small className="text-muted d-block mb-1">Tên</small>
                                            <strong className="text-dark">{formData.name}</strong>
                                        </div>
                                    )}

                                    {this.renderArrayField("Facebook UID", formData.uidFbs, "primary")}
                                    {this.renderArrayField("Facebook Group", formData.uidGroupsFbs, "primary")}
                                    {this.renderArrayField("Instagram", formData.uidInstagram, "danger")}
                                    {this.renderArrayField("Threads", formData.uidThreads, "dark")}
                                    {this.renderArrayField("Twitter/X", formData.uidTwitter, "info")}
                                    {this.renderArrayField("TikTok", formData.uidTikTok, "dark")}
                                    {this.renderArrayField("YouTube", formData.uidYoutube, "danger")}
                                    {this.renderArrayField("Số điện thoại", formData.phones, "success")}
                                    {this.renderArrayField("Website", formData.web, "warning")}

                                    {formData.stkIds && formData.stkIds.length > 0 && (
                                        <div className="mb-2">
                                            <small className="text-muted d-block mb-2">Tài khoản ngân hàng</small>
                                            <div className="d-flex flex-wrap gap-2">
                                                {formData.stkIds.map((stk, index) => {
                                                    let stkData;
                                                    try {
                                                        stkData = JSON.parse(stk);
                                                    } catch (e) {
                                                        stkData = { bankCode: "N/A", stk: stk, name: "" };
                                                    }
                                                    return (
                                                        <div key={index} className="bg-light p-2 rounded border">
                                                            <small className="d-block">
                                                                <strong>{stkData.bankCode}</strong>
                                                            </small>
                                                            <small className="text-muted">
                                                                {stkData.stk} - {stkData.name}
                                                            </small>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </CardBody>
                            </Card>

                            {/* Card 3: Thông tin Nạn nhân */}
                            <Card className="mb-3 shadow-sm">
                                <CardHeader className="bg-success text-white">
                                    <strong>
                                        <i className="pe-7s-help1 me-2"></i>Thông tin Nạn nhân
                                    </strong>
                                </CardHeader>
                                <CardBody>
                                    {this.renderArrayField("Tên nạn nhân", formData.nameVictim, "info")}
                                    {this.renderArrayField("SĐT nạn nhân", formData.phoneVictim, "success")}
                                    {this.renderArrayField("Facebook UID", formData.vtUidFbs, "primary")}
                                    {!formData.nameVictim?.length && !formData.phoneVictim?.length && !formData.vtUidFbs?.length && (
                                        <p className="text-muted mb-0">
                                            <em>Chưa có thông tin</em>
                                        </p>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>

                        <Col lg={6} md={12} sm={12}>
                            {/* Card 4: Tài sản liên quan */}
                            <Card className="mb-3 shadow-sm">
                                <CardHeader className="bg-warning text-dark">
                                    <strong>
                                        <i className="pe-7s-portfolio me-2"></i>Tài sản liên quan
                                    </strong>
                                </CardHeader>
                                <CardBody>
                                    {this.renderArrayField("Facebook UID", formData.assetsUidFbs, "primary")}
                                    {this.renderArrayField("Instagram", formData.assetsUidInstagram, "danger")}
                                    {this.renderArrayField("Twitter/X", formData.assetsUidTwitter, "info")}
                                    {this.renderArrayField("YouTube", formData.assetsUidYoutube, "danger")}
                                    {this.renderArrayField("TikTok", formData.assetsUidTikTok, "dark")}
                                    {this.renderArrayField("Threads", formData.assetsUidThreads, "dark")}
                                    {this.renderArrayField("Business Manager ID", formData.bmId, "warning")}
                                    {this.renderArrayField("TKQC ID", formData.tkqcId, "warning")}

                                    {formData.assetsScammed && (
                                        <div className="mb-2">
                                            <small className="text-muted d-block mb-2">Tài sản bị lừa đảo khác</small>
                                            <div className="p-3 bg-light border-start border-warning border-3 rounded">{formData.assetsScammed}</div>
                                        </div>
                                    )}

                                    {!formData.assetsUidFbs?.length &&
                                        !formData.assetsUidInstagram?.length &&
                                        !formData.assetsUidTwitter?.length &&
                                        !formData.assetsUidYoutube?.length &&
                                        !formData.assetsUidTikTok?.length &&
                                        !formData.assetsUidThreads?.length &&
                                        !formData.bmId?.length &&
                                        !formData.tkqcId?.length &&
                                        !formData.assetsScammed && (
                                            <p className="text-muted mb-0">
                                                <em>Chưa có thông tin</em>
                                            </p>
                                        )}
                                </CardBody>
                            </Card>

                            {/* Card 5: Bằng chứng & Mô tả */}
                            <Card className="mb-3 shadow-sm">
                                <CardHeader className="bg-info text-white">
                                    <strong>
                                        <i className="pe-7s-file me-2"></i>Bằng chứng & Mô tả
                                    </strong>
                                </CardHeader>
                                <CardBody>
                                    {formData.files && formData.files.length > 0 && (
                                        <div className="mb-3">
                                            <small className="text-muted d-block mb-2">File bằng chứng ({formData.files.length} file)</small>
                                            <div className="">
                                                {formData.files.map((file, index) => (
                                                    <div key={index} className="d-flex align-items-center mb-2 p-2 bg-light border rounded">
                                                        <FontAwesomeIcon icon={faFile} className="me-2 text-info" />
                                                        <div className="flex-grow-1">
                                                            <div className="fw-bold small">{file.fileName}</div>
                                                            <small className="text-muted">{this.formatFileSize(file.size)}</small>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div>
                                        <small className="text-muted d-block mb-2">Mô tả hành vi lừa đảo</small>
                                        <div className="p-3 bg-light border-start border-info border-3 rounded" style={{ minHeight: "100px" }}>
                                            {formData.note || <em className="text-muted">Chưa có mô tả</em>}
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>

                    <div className="text-center mt-4 pt-3 border-top">
                        <Button
                            color="success"
                            size="lg"
                            onClick={this.handleSubmit}
                            disabled={!isValid}
                            className="px-5 py-3 shadow"
                            style={{ fontSize: "1.1rem" }}>
                            <FontAwesomeIcon icon={faCheckCircle} className="me-2" />
                            Xác nhận và Gửi báo cáo
                        </Button>
                        {!isValid && (
                            <div className="mt-3">
                                <small className="text-muted">Vui lòng hoàn thiện các thông tin bắt buộc ở các bước trước</small>
                            </div>
                        )}
                    </div>
                </div>
            </Fragment>
        );
    }
}

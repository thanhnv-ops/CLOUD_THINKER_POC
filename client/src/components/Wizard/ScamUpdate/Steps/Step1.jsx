import React, { Fragment } from "react";
import { Row, Col, FormGroup, Label, Input } from "reactstrap";

export default class Step1 extends React.Component {
    handleReportTypeChange = e => {
        const { updateFormData } = this.props;
        updateFormData("reportType", e.target.value);
        if (e.target.value === "victim") {
            updateFormData("quote", "");
        }
    };

    handleQuoteChange = e => {
        const { updateFormData } = this.props;
        updateFormData("quote", e.target.value);
    };

    render() {
        const { formData } = this.props;
        console.log(formData);
        return (
            <Fragment>
                <div className="form-wizard-content">
                    <h5 className="mb-4">Bạn là ai?</h5>

                    <FormGroup tag="fieldset">
                        <legend className="col-form-label">Loại người báo cáo</legend>
                        <FormGroup check>
                            <Label check>
                                <Input
                                    type="radio"
                                    name="reportType"
                                    value="victim"
                                    checked={formData.reportType === "victim"}
                                    onChange={this.handleReportTypeChange}
                                />{" "}
                                Tôi là nạn nhân
                            </Label>
                        </FormGroup>
                        <FormGroup check>
                            <Label check>
                                <Input
                                    type="radio"
                                    name="reportType"
                                    value="witness"
                                    checked={formData.reportType === "witness"}
                                    onChange={this.handleReportTypeChange}
                                />{" "}
                                Tôi là người chứng kiến
                            </Label>
                        </FormGroup>
                        <FormGroup check>
                            <Label check>
                                <Input
                                    type="radio"
                                    name="reportType"
                                    value="report_for_other"
                                    checked={formData.reportType === "report_for_other"}
                                    onChange={this.handleReportTypeChange}
                                />{" "}
                                Tôi báo cáo hộ
                            </Label>
                        </FormGroup>
                    </FormGroup>

                    {formData.reportType && formData.reportType === "report_for_other" && (
                        <Row className="mt-4">
                            <Col md={12}>
                                <FormGroup>
                                    <Label for="quote">
                                        Dẫn chứng / Lý do báo cáo <span className="text-danger">*</span>
                                    </Label>
                                    <Input
                                        type="textarea"
                                        name="quote"
                                        id="quote"
                                        rows="4"
                                        placeholder="Vui lòng mô tả chi tiết lý do báo cáo (tối thiểu 10 ký tự)"
                                        value={formData.quote}
                                        onChange={this.handleQuoteChange}
                                    />
                                    {formData.quote && formData.quote.length < 10 && (
                                        <small className="text-danger">Vui lòng nhập tối thiểu 10 ký tự</small>
                                    )}
                                </FormGroup>
                            </Col>
                        </Row>
                    )}

                    {!formData.reportType && <div className="alert alert-info mt-3">Vui lòng chọn loại người báo cáo để tiếp tục</div>}
                </div>
            </Fragment>
        );
    }
}

import React, { Fragment, Component } from "react";
import { Row, Col, FormGroup, Label, Input, Button, Badge, Spinner } from "reactstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTimes } from "@fortawesome/free-solid-svg-icons";
import {
    extractYouTubeChannelId,
    extractFacebookUid,
    extractInstagramUserId,
    extractThreadsUserId,
    extractTwitterUserId,
    extractTikTokUserId,
} from "../../../../services/getInfoService";

const ASSET_FIELDS = [
    { value: "assetsUidFbs", label: "Facebook UID", placeholder: "Nhập Facebook UID hoặc Link" },
    { value: "assetsUidInstagram", label: "Instagram UID", placeholder: "Nhập Instagram UID hoặc Link" },
    { value: "assetsUidTwitter", label: "Twitter/X UID", placeholder: "Nhập Twitter UID hoặc Link" },
    { value: "assetsUidYoutube", label: "YouTube UID", placeholder: "Nhập YouTube UID hoặc Link" },
    { value: "assetsUidTikTok", label: "TikTok UID", placeholder: "Nhập TikTok UID hoặc Link" },
    { value: "assetsUidThreads", label: "Threads UID", placeholder: "Nhập Threads UID hoặc Link" },
    { value: "bmId", label: "Business Manager ID", placeholder: "Nhập BM ID" },
    { value: "tkqcId", label: "Tài khoản quảng cáo ID", placeholder: "Nhập TKQC ID" },
];

export default class Step4 extends Component {
    state = {
        selectedField: "",
        tempInputValue: "",
        isLoadingId: false,
    };

    // Kiểm tra xem input có phải là URL không
    isUrl = input => {
        return input.includes("http://") || input.includes("https://") || input.includes("www.") || input.includes(".com");
    };

    // Lấy ID từ link dựa trên platform
    getIdFromLink = async (field, link) => {
        try {
            switch (field) {
                case "assetsUidFbs":
                    return await extractFacebookUid(link);
                case "assetsUidInstagram":
                    return await extractInstagramUserId(link);
                case "assetsUidThreads":
                    return await extractThreadsUserId(link);
                case "assetsUidTwitter":
                    return await extractTwitterUserId(link);
                case "assetsUidTikTok":
                    return await extractTikTokUserId(link);
                case "assetsUidYoutube":
                    return await extractYouTubeChannelId(link);
                default:
                    return null;
            }
        } catch (error) {
            console.error("Error extracting ID:", error);
            return null;
        }
    };

    addToArray = async () => {
        const { formData, updateFormData } = this.props;
        const { selectedField, tempInputValue } = this.state;

        if (!selectedField || !tempInputValue.trim()) return;

        let finalValue = tempInputValue.trim();

        // Chỉ xử lý link nếu là trường mạng xã hội (không phải bmId hoặc tkqcId)
        const isSocialField = [
            "assetsUidFbs",
            "assetsUidInstagram",
            "assetsUidTwitter",
            "assetsUidYoutube",
            "assetsUidTikTok",
            "assetsUidThreads",
        ].includes(selectedField);

        if (isSocialField && this.isUrl(finalValue)) {
            this.setState({ isLoadingId: true });
            try {
                const extractedId = await this.getIdFromLink(selectedField, finalValue);
                if (extractedId) {
                    finalValue = extractedId;
                } else {
                    alert("Không thể lấy ID từ link. Vui lòng kiểm tra lại link hoặc nhập ID trực tiếp.");
                    this.setState({ isLoadingId: false });
                    return;
                }
            } catch (error) {
                alert("Có lỗi xảy ra khi lấy ID từ link.");
                this.setState({ isLoadingId: false });
                return;
            } finally {
                this.setState({ isLoadingId: false });
            }
        }

        const currentArray = formData[selectedField] || [];
        updateFormData(selectedField, [...currentArray, finalValue]);
        this.setState({ tempInputValue: "", selectedField: "" });
    };

    removeFromArray = (key, index) => {
        const { formData, updateFormData } = this.props;
        const currentArray = formData[key] || [];
        const newArray = currentArray.filter((_, i) => i !== index);
        updateFormData(key, newArray);
    };

    // renderInputField = () => {
    //     const { selectedField, tempInputValue, isLoadingId } = this.state;

    //     if (!selectedField) return null;

    //     const field = ASSET_FIELDS.find(f => f.value === selectedField);

    //     return (
    //         <div className="border p-3 rounded mb-3">
    //             <Row>
    //                 <Col lg={10} md={9} sm={12}>
    //                     <FormGroup>
    //                         <Label>{field.label}</Label>
    //                         <Input
    //                             type="text"
    //                             value={tempInputValue}
    //                             onChange={e => this.setState({ tempInputValue: e.target.value })}
    //                             placeholder={field.placeholder}
    //                             disabled={isLoadingId}
    //                             onKeyDown={e => {
    //                                 if (e.key === "Enter" && !isLoadingId) {
    //                                     e.preventDefault();
    //                                     this.addToArray();
    //                                 }
    //                             }}
    //                         />
    //                         {isLoadingId && <small className="text-info">Đang lấy ID từ link...</small>}
    //                     </FormGroup>
    //                 </Col>
    //                 <Col lg={2} md={3} sm={12} className="d-flex align-items-end">
    //                     <FormGroup className="w-100">
    //                         <Button color="primary" onClick={this.addToArray} block disabled={isLoadingId}>
    //                             {isLoadingId ? <Spinner size="sm" /> : <FontAwesomeIcon icon={faPlus} />} {isLoadingId ? "Đang xử lý..." : "Thêm"}
    //                         </Button>
    //                     </FormGroup>
    //                 </Col>
    //             </Row>
    //         </div>
    //     );
    // };

    renderInputField = () => {
        const { selectedField, tempInputValue, isLoadingId } = this.state;

        return (
            <Row className="mb-3">
                <Col lg={4} md={4} sm={12}>
                    <FormGroup>
                        <Label>Loại mạng xã hội</Label>
                        <Input
                            type="select"
                            value={selectedField}
                            onChange={e =>
                                this.setState({
                                    selectedField: e.target.value,
                                    tempInputValue: "",
                                })
                            }>
                            <option value="">-- Chọn loại --</option>
                            {ASSET_FIELDS.map(platform => (
                                <option key={platform.value} value={platform.value}>
                                    {platform.label}
                                </option>
                            ))}
                        </Input>
                    </FormGroup>
                </Col>
                <Col lg={6} md={5} sm={12}>
                    <FormGroup>
                        <Label>UID / ID hoặc Link</Label>
                        <Input
                            type="text"
                            value={tempInputValue}
                            onChange={e => this.setState({ tempInputValue: e.target.value })}
                            placeholder={
                                selectedField
                                    ? `Nhập ID hoặc Link ${ASSET_FIELDS.find(p => p.value === selectedField)?.label}`
                                    : "Chọn loại mạng xã hội trước"
                            }
                            disabled={!selectedField || isLoadingId}
                            onKeyDown={e => {
                                if (e.key === "Enter" && selectedField && !isLoadingId) {
                                    e.preventDefault();
                                    this.addToArray(selectedField);
                                }
                            }}
                        />
                        {isLoadingId && <small className="text-info">Đang lấy ID từ link...</small>}
                    </FormGroup>
                </Col>
                <Col lg={2} md={3} sm={12} className="d-flex align-items-end">
                    <FormGroup className="w-100">
                        <Button
                            color="primary"
                            onClick={() => this.addToArray(selectedField)}
                            block
                            disabled={!selectedField || !tempInputValue.trim() || isLoadingId}>
                            {isLoadingId ? <Spinner size="sm" /> : <FontAwesomeIcon icon={faPlus} />} {isLoadingId ? "Đang xử lý..." : "Thêm"}
                        </Button>
                    </FormGroup>
                </Col>
            </Row>
        );
    };

    render() {
        const { formData, updateFormData } = this.props;

        return (
            <Fragment>
                <div className="form-wizard-content">
                    <h5 className="mb-4">Tài sản liên quan</h5>

                    <h6 className="mb-3">Tài khoản / Tài sản mạng xã hội & Quảng cáo</h6>

                    {this.renderInputField()}

                    {ASSET_FIELDS.map(field => {
                        const items = formData[field.value] || [];
                        if (items.length === 0) return null;

                        return (
                            <div key={field.value} className="mb-3">
                                <Label className="fw-bold">{field.label}:</Label>
                                <div className="d-flex flex-wrap gap-2">
                                    {items.map((item, index) => (
                                        <Button className="pe-1" color="light">
                                            {item}
                                            <span
                                                className="badge rounded-pill bg-light badge-hover"
                                                onClick={() => this.removeFromArray(field.value, index)}>
                                                <FontAwesomeIcon icon={faTimes} />
                                            </span>
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        );
                    })}

                    <hr className="my-4" />
                    <h6 className="mb-3">Tài sản bị lừa đảo khác</h6>

                    <FormGroup>
                        <Label for="assetsScammed">Mô tả tài sản bị lừa đảo</Label>
                        <Input
                            type="textarea"
                            name="assetsScammed"
                            id="assetsScammed"
                            rows="4"
                            placeholder="Ví dụ: Macbook Pro M2, 20 triệu VNĐ"
                            value={formData.assetsScammed}
                            onChange={e => updateFormData("assetsScammed", e.target.value)}
                        />
                        <small className="text-muted">Mô tả chi tiết các tài sản khác bị lừa đảo (nếu có)</small>
                    </FormGroup>
                </div>
            </Fragment>
        );
    }
}

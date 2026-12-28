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

const SOCIAL_PLATFORMS = [
    { value: "vtUidFbs", label: "Facebook UID", placeholder: "Nhập Facebook UID hoặc Link" },
    { value: "vtUidTikTok", label: "TikTok UID", placeholder: "Nhập TikTok UID hoặc Link" },
    { value: "vtUidYoutube", label: "YouTube UID", placeholder: "Nhập YouTube UID hoặc Link" },
    { value: "vtUidInstagram", label: "Instagram UID", placeholder: "Nhập Instagram UID hoặc Link" },
    { value: "vtUidTwitter", label: "Twitter/X UID", placeholder: "Nhập Twitter/X UID hoặc Link" },
    { value: "vtUidThreads", label: "Threads UID", placeholder: "Nhập Threads UID hoặc Link" },
];

export default class Step3 extends Component {
    state = {
        tempName: "",
        tempPhone: "",
        selectedPlatform: "",
        tempSocialId: "",
        isLoadingId: false,
    };

    // Kiểm tra xem input có phải là URL không
    isUrl = input => {
        return input.includes("http://") || input.includes("https://") || input.includes("www.") || input.includes(".com");
    };

    // Lấy ID từ link dựa trên platform
    getIdFromLink = async (platform, link) => {
        try {
            switch (platform) {
                case "vtUidFbs":
                    return await extractFacebookUid(link);
                case "vtUidInstagram":
                    return await extractInstagramUserId(link);
                case "vtUidThreads":
                    return await extractThreadsUserId(link);
                case "vtUidTwitter":
                    return await extractTwitterUserId(link);
                case "vtUidTikTok":
                    return await extractTikTokUserId(link);
                case "vtUidYoutube":
                    return await extractYouTubeChannelId(link);
                default:
                    return null;
            }
        } catch (error) {
            console.error("Error extracting ID:", error);
            return null;
        }
    };

    addName = () => {
        const { formData, updateFormData } = this.props;
        const { tempName } = this.state;
        if (!tempName.trim()) return;
        updateFormData("nameVictim", [...formData.nameVictim, tempName.trim()]);
        this.setState({ tempName: "" });
    };

    addPhone = () => {
        const { formData, updateFormData } = this.props;
        const { tempPhone } = this.state;
        if (!tempPhone.trim()) return;
        updateFormData("phoneVictim", [...formData.phoneVictim, tempPhone.trim()]);
        this.setState({ tempPhone: "" });
    };

    addSocialId = async () => {
        const { formData, updateFormData } = this.props;
        const { selectedPlatform, tempSocialId } = this.state;
        if (!selectedPlatform || !tempSocialId.trim()) return;

        let finalValue = tempSocialId.trim();

        // Kiểm tra xem input có phải là URL không
        if (this.isUrl(finalValue)) {
            this.setState({ isLoadingId: true });
            try {
                const extractedId = await this.getIdFromLink(selectedPlatform, finalValue);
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

        const currentArray = formData[selectedPlatform] || [];
        updateFormData(selectedPlatform, [...currentArray, finalValue]);
        this.setState({ tempSocialId: "" });
    };

    removeFromArray = (key, index) => {
        const { formData, updateFormData } = this.props;
        const currentArray = formData[key] || [];
        const newArray = currentArray.filter((_, i) => i !== index);
        updateFormData(key, newArray);
    };

    render() {
        const { formData } = this.props;
        const { tempName, tempPhone, selectedPlatform, tempSocialId, isLoadingId } = this.state;

        return (
            <Fragment>
                <div className="form-wizard-content">
                    <h5 className="mb-4">Thông tin Nạn nhân</h5>

                    {/* Tên nạn nhân */}
                    <h6 className="mb-3">Tên nạn nhân</h6>
                    <Row>
                        <Col lg={10} md={9} sm={12}>
                            <FormGroup>
                                <Input
                                    type="text"
                                    value={tempName}
                                    onChange={e => this.setState({ tempName: e.target.value })}
                                    placeholder="Nhập tên nạn nhân"
                                    onKeyDown={e => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            this.addName();
                                        }
                                    }}
                                />
                            </FormGroup>
                        </Col>
                        <Col lg={2} md={3} sm={12}>
                            <Button color="primary" onClick={this.addName} block>
                                <FontAwesomeIcon icon={faPlus} /> Thêm
                            </Button>
                        </Col>
                    </Row>
                    {formData.nameVictim.length > 0 && (
                        <div className="mb-2 d-flex align-items-center flex-wrap">
                            <span className="fw-bold me-2" style={{ minWidth: "150px" }}>
                                <i className="pe-7s-user me-1"></i>
                                Tên nạn nhân:
                            </span>
                            <div className="d-flex flex-wrap gap-2">
                                {formData.nameVictim.map((item, index) => (
                                    <Button className="pe-1" color="light">
                                        {item}
                                        <span
                                            className="badge rounded-pill bg-light badge-hover"
                                            onClick={() => this.removeFromArray("nameVictim", index)}>
                                            <FontAwesomeIcon icon={faTimes} />
                                        </span>
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}

                    <hr className="my-4" />

                    {/* Số điện thoại */}
                    <h6 className="mb-3">Số điện thoại nạn nhân</h6>
                    <Row>
                        <Col lg={10} md={9} sm={12}>
                            <FormGroup>
                                <Input
                                    type="text"
                                    value={tempPhone}
                                    onChange={e => this.setState({ tempPhone: e.target.value })}
                                    placeholder="Nhập số điện thoại"
                                    onKeyDown={e => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            this.addPhone();
                                        }
                                    }}
                                />
                            </FormGroup>
                        </Col>
                        <Col lg={2} md={3} sm={12}>
                            <Button color="primary" onClick={this.addPhone} block>
                                <FontAwesomeIcon icon={faPlus} /> Thêm
                            </Button>
                        </Col>
                    </Row>
                    {formData.phoneVictim.length > 0 && (
                        <div className="mb-2 d-flex align-items-center flex-wrap">
                            <span className="fw-bold me-2" style={{ minWidth: "150px" }}>
                                <i className="pe-7s-call me-1"></i>
                                Số điện thoại:
                            </span>
                            <div className="d-flex flex-wrap gap-2">
                                {formData.phoneVictim.map((item, index) => (
                                    <Button className="pe-1" color="light">
                                        {item}
                                        <span
                                            className="badge rounded-pill bg-light badge-hover"
                                            onClick={() => this.removeFromArray("phoneVictim", index)}>
                                            <FontAwesomeIcon icon={faTimes} />
                                        </span>
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}

                    <hr className="my-4" />

                    {/* Social Media UIDs */}
                    <h6 className="mb-3">ID mạng xã hội nạn nhân</h6>
                    <Row className="mb-3">
                        <Col lg={4} md={4} sm={12}>
                            <FormGroup>
                                <Label>Loại mạng xã hội</Label>
                                <Input
                                    type="select"
                                    value={selectedPlatform}
                                    onChange={e => this.setState({ selectedPlatform: e.target.value, tempSocialId: "" })}>
                                    <option value="">-- Chọn loại --</option>
                                    {SOCIAL_PLATFORMS.map(platform => (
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
                                    value={tempSocialId}
                                    onChange={e => this.setState({ tempSocialId: e.target.value })}
                                    placeholder={
                                        selectedPlatform
                                            ? SOCIAL_PLATFORMS.find(p => p.value === selectedPlatform)?.placeholder
                                            : "Chọn loại mạng xã hội trước"
                                    }
                                    disabled={!selectedPlatform || isLoadingId}
                                    onKeyDown={e => {
                                        if (e.key === "Enter" && selectedPlatform && !isLoadingId) {
                                            e.preventDefault();
                                            this.addSocialId();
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
                                    onClick={this.addSocialId}
                                    block
                                    disabled={!selectedPlatform || !tempSocialId.trim() || isLoadingId}>
                                    {isLoadingId ? <Spinner size="sm" /> : <FontAwesomeIcon icon={faPlus} />} {isLoadingId ? "Đang xử lý..." : "Thêm"}
                                </Button>
                            </FormGroup>
                        </Col>
                    </Row>

                    {/* Display social media IDs */}
                    {SOCIAL_PLATFORMS.map(platform => {
                        const items = formData[platform.value] || [];
                        if (items.length === 0) return null;

                        return (
                            <div key={platform.value} className="mb-2 d-flex align-items-center flex-wrap">
                                <span className="fw-bold me-2" style={{ minWidth: "150px" }}>
                                    <i className="pe-7s-id me-1"></i>
                                    {platform.label}:
                                </span>
                                <div className="d-flex flex-wrap gap-2">
                                    {items.map((item, index) => (
                                        <Button className="pe-1" color="light">
                                            {item}
                                            <span
                                                className="badge rounded-pill bg-light badge-hover"
                                                onClick={() => this.removeFromArray(platform.value, index)}>
                                                <FontAwesomeIcon icon={faTimes} />
                                            </span>
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        );
                    })}

                    {formData.nameVictim.length === 0 &&
                        formData.phoneVictim.length === 0 &&
                        !SOCIAL_PLATFORMS.some(p => formData[p.value]?.length > 0) && (
                            <div className="alert alert-info mt-3">Vui lòng thêm ít nhất một thông tin về nạn nhân</div>
                        )}
                </div>
            </Fragment>
        );
    }
}

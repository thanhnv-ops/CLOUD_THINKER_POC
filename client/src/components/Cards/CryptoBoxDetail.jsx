import { Button, Card, CardBody, Col, Container, Input, InputGroup, Label, ListGroup, ListGroupItem, Row } from "reactstrap";
import SweetAlert from "react-bootstrap-sweetalert";

import CryptoBoxHeader from "./components/CryptoBoxHeader";
import CopyToClipboard from "react-copy-to-clipboard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Select from "react-select";
import { faFacebookMessenger } from "@fortawesome/free-brands-svg-icons";
import { faCopy, faSpinner, faTrashAlt } from "@fortawesome/free-solid-svg-icons";
import { library } from "@fortawesome/fontawesome-svg-core";
import { fab } from "@fortawesome/free-brands-svg-icons";
import { useEffect, useState } from "react";
import { transformTags } from "../../DemoPages/Box";
import { useDispatch, useSelector } from "react-redux";
import { formatDate } from "../../DemoPages/Transactions/Tables/data";
import {
    addNoteService,
    deleteNoteService,
    getFBInfo,
    getInfoService,
    lockBoxService,
    updateBoxService,
} from "../../services/cryptoBoxTransactionService";
import { addNote, deleteNote, getBoxByIdNoLoad } from "../../reducers/cryptoBoxTransactionSlice";
import PartyCustomer from "./components/PartyCustomer";
import { fetchTags } from "../../services/tagService";
import { findColorByValue } from "../../DemoPages/Tag/Tables";
import { useCallback } from "react";
import { checkScamService } from "../../services/customerService";
import { cryptoNum } from "../../utils/variables";
import AvatarImage from "../Image";
import CreatableSelect from "react-select/creatable";

const customSelectStyles = {
    control: base => ({
        ...base,
        minHeight: 38,
    }),
};
const DropdownIndicator = () => null;
const ClearIndicator = () => null;
const IndicatorSeparator = () => null;

library.add(fab, faSpinner);

const customStyles = {
    multiValue: (styles, { data }) => ({
        ...styles,
        backgroundColor: data.color,
        color: "white",
        borderRadius: "5px",
    }),
    multiValueLabel: styles => ({
        ...styles,
        color: "white",
    }),
    option: (styles, { data, isFocused, isSelected }) => ({
        ...styles,
        color: data.color,
        cursor: "pointer",
    }),
};

const CryptoBoxDetail = ({ isMobile }) => {
    const [input, setInput] = useState({
        name: "",
        messengerId: "",
        isEncrypted: false,
        buyerId: "",
        sellerId: "",
        tags: [],
        buyerTags: [],
        sellerTags: [],
        buyerPhone: [],
        sellerPhone: [],
        buyerInternalNotes: [],
        sellerInternalNotes: [],
    });
    const [note, setNote] = useState("");
    const [buyerInternalNote, setBuyerInternalNote] = useState("");
    const [sellerInternalNote, setSellerInternalNote] = useState("");
    const [buyerOpen, setBuyerOpen] = useState(false);
    const [sellerOpen, setSellerOpen] = useState(false);
    const [buyerScam, setBuyerScam] = useState(false);
    const [sellerScam, setSellerScam] = useState(false);
    const [buyerScamMsg, setBuyerScamMsg] = useState([]);
    const [sellerScamMsg, setSellerScamMsg] = useState([]);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState({
        alert: false,
        errorMsg: "",
    });

    const box = useSelector(state => state.cryptoBox.box);
    const sender = useSelector(state => state.cryptoBox.sender);
    const [buyerSender, setBuyerSender] = useState(null);
    const [sellerSender, setSellerSender] = useState(null);
    const [tags, setTags] = useState([]);

    const checkScam = useCallback(
        async facebookId => {
            try {
                const data = await checkScamService({ facebookId });

                if (data.status) {
                    let msg = [];

                    if (data.data.blackList) {
                        msg.push("Tài khoản này thuộc blacklist");
                    }
                    const activeTags = data.data.tags.filter(item => item.isOn === true);

                    if (activeTags.length > 0) {
                        msg = msg.concat(activeTags.map(item => `Tài khoản này bị gắn tag ${item.name}`));
                    }
                    if (input.buyerId === facebookId) {
                        if (msg.length > 0) {
                            setBuyerScam(true);
                            setBuyerScamMsg(msg);
                        } else {
                            setBuyerScam(false);
                            setBuyerScamMsg([]);
                        }
                    }
                    if (input.sellerId === facebookId) {
                        if (msg.length > 0) {
                            setSellerScam(true);
                            setSellerScamMsg(msg);
                        } else {
                            setSellerScam(false);
                            setSellerScamMsg([]);
                        }
                    }
                } else {
                    if (input.buyerId === facebookId) {
                        setBuyerScam(false);
                        setBuyerScamMsg([]);
                    } else if (input.sellerId === facebookId) {
                        setSellerScam(false);
                        setSellerScamMsg([]);
                    }
                }
            } catch (err) {
                console.error(err);
            }
        },
        [input.buyerId, input.sellerId]
    );

    useEffect(() => {
        setBuyerSender(box.buyer);
        if (box.buyer?.facebookId) checkScam(box.buyer.facebookId);
    }, [box.buyer, checkScam]);

    useEffect(() => {
        setSellerSender(box.seller);
        if (box.seller?.facebookId) checkScam(box.seller.facebookId);
    }, [box.seller, checkScam]);

    useEffect(() => {
        if (input.buyerId) checkScam(input.buyerId);
    }, [input.buyerId, checkScam]);

    useEffect(() => {
        if (input.sellerId) checkScam(input.sellerId);
    }, [input.sellerId, checkScam]);

    useEffect(() => {
        const ac = new AbortController();
        let alive = true;

        (async () => {
            try {
                const res = await fetchTags({ signal: ac.signal }); // nếu fetchTags hỗ trợ signal
                if (!alive) return; // component đã unmount
                setTags(
                    res.tags.map(item => ({
                        label: item.name,
                        value: item._id,
                        color: findColorByValue(item.color),
                    }))
                );
            } catch (err) {
                // nếu là huỷ thì bỏ qua
                if (err?.name !== "AbortError") {
                    console.error("fetchTags failed:", err);
                }
            }
        })();

        return () => {
            alive = false;
            ac.abort(); // huỷ request đang pending
        };
    }, []);

    const dispatch = useDispatch();

    useEffect(() => {
        if (!box || !box._id) return;
        setInput({
            name: box.name || "",
            messengerId: box.messengerId || "",
            isEncrypted: box.isEncrypted || false,
            buyerId: box.buyer?.facebookId || "",
            sellerId: box.seller?.facebookId || "",
            tags: transformTags(box.tags) || [],
            buyerTags: transformTags(box.buyerTags) || [],
            sellerTags: transformTags(box.sellerTags) || [],
            buyerPhone: box.buyer?.phone || [],
            sellerPhone: box.seller?.phone || [],
            buyerInternalNotes: box.buyer?.internalNotes || [],
            sellerInternalNotes: box.seller?.internalNotes || [],
        });
    }, [box]);

    const handleSave = async () => {
        try {
            setLoading(true);
            await updateBoxService(box._id, input);
            await dispatch(getBoxByIdNoLoad(box._id));
            setLoading(false);
        } catch (error) {
            setLoading(false);
            setError({
                alert: true,
                errorMsg: error,
            });
        }
    };

    const handleLock = async () => {
        try {
            setLoading(true);
            await lockBoxService(box._id);
            await dispatch(getBoxByIdNoLoad(box._id));
            setLoading(false);
        } catch (error) {
            setLoading(false);
            setError({
                alert: true,
                errorMsg: error,
            });
        }
    };

    const handleGetInfo = async () => {
        try {
            setLoading(true);
            await getInfoService(box._id);
            await dispatch(getBoxByIdNoLoad(box._id));
            setLoading(false);
        } catch (error) {
            setLoading(false);
            setError({
                alert: true,
                errorMsg: error,
            });
        }
    };

    const handleAddNote = async () => {
        try {
            await addNoteService(box._id, note);
            dispatch(addNote(note));
        } catch (error) {
            setError({
                alert: true,
                errorMsg: error,
            });
        }
    };

    const handleDeleteNote = async note => {
        try {
            await deleteNoteService(box._id, note);
            dispatch(deleteNote(note));
        } catch (error) {
            setError({
                alert: true,
                errorMsg: error,
            });
        }
    };

    const getFB = async id => {
        try {
            setLoading(true);
            await getFBInfo(id);
            await dispatch(getBoxByIdNoLoad(box._id));
            setLoading(false);
        } catch (error) {
            setLoading(false);
            setError({
                alert: true,
                errorMsg: error,
            });
        }
    };

    const handleAddBuyerInternalNote = async () => {
        if (!buyerInternalNote) return;
        await setInput(prevState => ({
            ...prevState,
            buyerInternalNotes: [...prevState.buyerInternalNotes, buyerInternalNote],
        }));
        setBuyerInternalNote("");
    };

    const handleAddSellerInternalNote = () => {
        if (!sellerInternalNote) return;
        setInput(prevState => ({
            ...prevState,
            sellerInternalNotes: [...prevState.sellerInternalNotes, sellerInternalNote],
        }));
        setSellerInternalNote("");
    };

    const handleDeleteBuyerInternalNote = note => {
        setInput(prevState => ({
            ...prevState,
            buyerInternalNotes: prevState.buyerInternalNotes.filter(item => item !== note),
        }));
    };

    const handleDeleteSellerInternalNote = note => {
        setInput(prevState => ({
            ...prevState,
            sellerInternalNotes: prevState.sellerInternalNotes.filter(item => item !== note),
        }));
    };

    const handleInputChange = e => {
        const { name, value } = e.target;
        setInput({
            ...input,
            [name]: value,
        });
    };

    return (
        <>
            <Container fluid>
                <Row>
                    <Col md="12">
                        <Card className="main-card mb-3">
                            <CryptoBoxHeader
                                status={box.status}
                                loading={loading}
                                isMobile={isMobile}
                                onLock={handleLock}
                                onGetInfo={handleGetInfo}
                                onSave={handleSave}
                            />
                            <CardBody>
                                <Row>
                                    <Col md={6} xs={12} className={!isMobile && "pe-2"}>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Link check</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <InputGroup>
                                                    <Input
                                                        type="text"
                                                        name="linkCheck"
                                                        id="name"
                                                        value={`https://check.tathanhan.com/${box.messengerId}/message_id`}
                                                        disabled
                                                    />
                                                    <CopyToClipboard text={`https://check.tathanhan.com/${box.messengerId}/message_id`}>
                                                        <button class="input-group-text">
                                                            <FontAwesomeIcon icon={faCopy} color="#545cd8"></FontAwesomeIcon>
                                                        </button>
                                                    </CopyToClipboard>
                                                </InputGroup>
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Bên mua</Label>
                                            </Col>
                                            <Col md={4} xs={6} className="pe-1 mb-3">
                                                <PartyCustomer
                                                    type="buyer"
                                                    value={input.buyerId}
                                                    onChange={e => {
                                                        const value = e.target.value;
                                                        const match = value.match(/(\d+)/);

                                                        setInput(prevState => ({
                                                            ...prevState,
                                                            buyerId: match ? match[0] : "",
                                                        }));
                                                        setBuyerOpen(false);
                                                    }}
                                                    isInvalid={buyerScam}
                                                    onClick={() => {
                                                        setBuyerOpen(!buyerOpen);
                                                    }}
                                                    onKeyDown={e => {
                                                        e.key === "Enter" && !loading && handleSave();
                                                    }}
                                                    isLoading={loading}
                                                    scamMsg={buyerScamMsg}
                                                    isDropdownOpen={buyerOpen}
                                                    scam={buyerScam}
                                                    sender={buyerSender}
                                                    senders={sender}
                                                    onToggleDropdown={() => setBuyerOpen(!buyerOpen)}
                                                    onSelectSuggestion={async value => {
                                                        await setInput({
                                                            ...input,
                                                            buyerId: value.facebookId,
                                                        });
                                                        setBuyerSender(value);
                                                    }}
                                                    getFB={getFB}
                                                />
                                            </Col>
                                            <Col md={4} xs={6} className="ps-1">
                                                <InputGroup>
                                                    <Input type="text" name="buyerName" id="buyerName" value={buyerSender?.nameCustomer} disabled />
                                                    <div className="input-group-text" style={{ padding: "0.1rem 0.44rem" }}>
                                                        <a
                                                            href={`https://www.facebook.com/${buyerSender?.facebookId}`}
                                                            rel="noreferrer"
                                                            target="_blank">
                                                            <AvatarImage
                                                                src={
                                                                    buyerSender && buyerSender.avatar
                                                                        ? buyerSender.avatar
                                                                        : "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"
                                                                }
                                                                name={buyerSender?.nameCustomer}
                                                                facebookId={buyerSender?.facebookId}
                                                                size={29}
                                                            />
                                                        </a>
                                                    </div>
                                                </InputGroup>
                                            </Col>
                                            <Col md={4} xs={0}></Col>
                                            <Col md={8} xs={12}>
                                                <CreatableSelect
                                                    isMulti
                                                    styles={customSelectStyles}
                                                    placeholder="Nhập số điện thoại rồi Enter"
                                                    value={input.buyerPhone.map(p => ({
                                                        label: p,
                                                        value: p,
                                                    }))}
                                                    onInputChange={value => {
                                                        return value.replace(/[^0-9]/g, "");
                                                    }}
                                                    onChange={selected =>
                                                        setInput({
                                                            ...input,
                                                            buyerPhone: selected ? selected.map(i => i.value) : [],
                                                        })
                                                    }
                                                    formatCreateLabel={input => `Thêm số: ${input}`}
                                                    noOptionsMessage={() => "Nhập số rồi nhấn Enter"}
                                                />
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Tags bên mua</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <Select
                                                    isMulti
                                                    options={tags}
                                                    styles={customStyles}
                                                    value={input.buyerTags}
                                                    onChange={value => {
                                                        setInput({ ...input, buyerTags: value });
                                                    }}
                                                    placeholder="Tags ..."
                                                    components={{ DropdownIndicator, ClearIndicator, IndicatorSeparator }}
                                                />
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Ghi chú nội bộ</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <InputGroup className="mb-2">
                                                    <Input
                                                        type="text"
                                                        name="buyerInternalNote"
                                                        id="buyerInternalNote"
                                                        value={buyerInternalNote}
                                                        onChange={e => setBuyerInternalNote(e.target.value)}
                                                        onKeyDown={e => e.key === "Enter" && handleAddBuyerInternalNote()}
                                                    />
                                                    <button className="input-group-text" onClick={handleAddBuyerInternalNote}>
                                                        <svg
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            height={19}
                                                            viewBox="0 0 56 56"
                                                            width={19}
                                                            fill="#545cd8">
                                                            <path d="m47.7928 9.5547c-1.2187 0-2.0859.8437-2.0859 2.0625 0 .8438.0469 1.5938.0469 2.7187 0 8.6953-3 12.2344-11.625 12.2344h-16.1485l-5.7656.3516 7.8985-7.2422 5.2031-5.2969c.375-.375.5859-.914.5859-1.4766 0-1.1718-.914-2.0156-2.0625-2.0156-.5625 0-1.0547.1875-1.5234.6328l-15.586 15.5625c-.4687.4453-.7265 1.0078-.7265 1.5703 0 .586.2578 1.125.7265 1.5938l15.5157 15.4922c.539.4922 1.0312.7031 1.5937.7031 1.1485 0 2.0625-.8437 2.0625-2.0156 0-.5625-.2109-1.1016-.5859-1.5l-5.2031-5.2969-7.875-7.1953 5.7421.3281h16.3594c11.1328 0 15.6565-4.875 15.6565-16.2187 0-1.3828-.047-2.5313-.1877-3.2578-.2112-.9376-.7733-1.7344-2.0157-1.7344z" />
                                                        </svg>
                                                    </button>
                                                </InputGroup>
                                                <ListGroup>
                                                    {input.buyerInternalNotes?.map((item, index) => (
                                                        <ListGroupItem key={index}>
                                                            <div className="todo-indicator bg-warning" />
                                                            <div className="widget-content p-0">
                                                                <div className="widget-content-wrapper">
                                                                    <div className="widget-content-left">
                                                                        <div className="widget-heading">{item}</div>
                                                                    </div>
                                                                    <div className="widget-content-right">
                                                                        <Button
                                                                            className="border-0 btn-transition"
                                                                            outline
                                                                            color="danger"
                                                                            onClick={() => {
                                                                                handleDeleteBuyerInternalNote(item);
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faTrashAlt} />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </ListGroupItem>
                                                    ))}
                                                </ListGroup>
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Ghi chú</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <InputGroup>
                                                    <Input
                                                        type="text"
                                                        name="note"
                                                        id="note"
                                                        value={note}
                                                        onChange={e => setNote(e.target.value)}
                                                        onKeyDown={e => e.key === "Enter" && handleAddNote()}
                                                    />
                                                    <button class="input-group-text" onClick={handleAddNote}>
                                                        <svg
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            height={19}
                                                            viewBox="0 0 56 56"
                                                            width={19}
                                                            fill="#545cd8">
                                                            <path d="m47.7928 9.5547c-1.2187 0-2.0859.8437-2.0859 2.0625 0 .8438.0469 1.5938.0469 2.7187 0 8.6953-3 12.2344-11.625 12.2344h-16.1485l-5.7656.3516 7.8985-7.2422 5.2031-5.2969c.375-.375.5859-.914.5859-1.4766 0-1.1718-.914-2.0156-2.0625-2.0156-.5625 0-1.0547.1875-1.5234.6328l-15.586 15.5625c-.4687.4453-.7265 1.0078-.7265 1.5703 0 .586.2578 1.125.7265 1.5938l15.5157 15.4922c.539.4922 1.0312.7031 1.5937.7031 1.1485 0 2.0625-.8437 2.0625-2.0156 0-.5625-.2109-1.1016-.5859-1.5l-5.2031-5.2969-7.875-7.1953 5.7421.3281h16.3594c11.1328 0 15.6565-4.875 15.6565-16.2187 0-1.3828-.047-2.5313-.1877-3.2578-.2112-.9376-.7733-1.7344-2.0157-1.7344z" />
                                                        </svg>
                                                    </button>
                                                </InputGroup>
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Danh sách ghi chú</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <ListGroup>
                                                    {box.notes.map((item, index) => {
                                                        return (
                                                            <ListGroupItem key={index}>
                                                                <div className="todo-indicator bg-warning" />
                                                                <div className="widget-content p-0">
                                                                    <div className="widget-content-wrapper">
                                                                        <div className="widget-content-left">
                                                                            <div className="widget-heading">{item}</div>
                                                                        </div>
                                                                        <div className="widget-content-right">
                                                                            <Button
                                                                                className="border-0 btn-transition"
                                                                                outline
                                                                                color="danger"
                                                                                onClick={() => {
                                                                                    handleDeleteNote(item);
                                                                                }}>
                                                                                <FontAwesomeIcon icon={faTrashAlt} />
                                                                            </Button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </ListGroupItem>
                                                        );
                                                    })}
                                                </ListGroup>
                                            </Col>
                                        </Row>
                                    </Col>

                                    <Col md={6} xs={12} className={!isMobile && "ps-2"}>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Messenger ID</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <InputGroup>
                                                    <Input
                                                        type="text"
                                                        name="messengerId"
                                                        id="messengerId"
                                                        value={input.messengerId}
                                                        onChange={e => {
                                                            const value = e.target.value;
                                                            if (/^\d*$/.test(value)) {
                                                                handleInputChange(e);
                                                            }
                                                        }}
                                                    />
                                                    <div class="input-group-text">
                                                        <a
                                                            href={
                                                                // box.isEncrypted
                                                                //     ? `https://www.messenger.com/e2ee/t/${box.messengerId}`
                                                                //     : `https://www.messenger.com/t/${box.messengerId}`
                                                                `https://m.me/${box.messengerId}`
                                                            }
                                                            rel="noreferrer"
                                                            target="_blank">
                                                            <FontAwesomeIcon icon={faFacebookMessenger} size="lg" />
                                                        </a>
                                                    </div>
                                                </InputGroup>
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Bên bán</Label>
                                            </Col>
                                            <Col md={4} xs={6} className="pe-1 mb-3">
                                                <PartyCustomer
                                                    type="seller"
                                                    value={input.sellerId}
                                                    onChange={e => {
                                                        const value = e.target.value;
                                                        const match = value.match(/(\d+)/);

                                                        setInput(prevState => ({
                                                            ...prevState,
                                                            sellerId: match ? match[0] : "",
                                                        }));
                                                        setSellerOpen(false);
                                                    }}
                                                    isInvalid={sellerScam}
                                                    onClick={() => {
                                                        setSellerOpen(!sellerOpen);
                                                    }}
                                                    onKeyDown={e => {
                                                        e.key === "Enter" && !loading && handleSave();
                                                    }}
                                                    isLoading={loading}
                                                    scamMsg={sellerScamMsg}
                                                    isDropdownOpen={sellerOpen}
                                                    scam={sellerScam}
                                                    sender={sellerSender}
                                                    senders={sender}
                                                    onToggleDropdown={() => setSellerOpen(!sellerOpen)}
                                                    onSelectSuggestion={async value => {
                                                        console.log(input);
                                                        await setInput({
                                                            ...input,
                                                            sellerId: value.facebookId,
                                                        });
                                                        console.log(input);
                                                        setSellerSender(value);
                                                    }}
                                                    getFB={getFB}
                                                />
                                            </Col>
                                            <Col md={4} xs={6} className="ps-1">
                                                <InputGroup>
                                                    <Input
                                                        type="text"
                                                        name="sellerName"
                                                        id="sellerName"
                                                        value={sellerSender?.nameCustomer}
                                                        disabled
                                                    />
                                                    <div className="input-group-text" style={{ padding: "0.1rem 0.44rem" }}>
                                                        <a
                                                            href={`https://www.facebook.com/${sellerSender?.facebookId}`}
                                                            rel="noreferrer"
                                                            target="_blank">
                                                            <AvatarImage
                                                                src={
                                                                    sellerSender && sellerSender.avatar
                                                                        ? sellerSender.avatar
                                                                        : "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"
                                                                }
                                                                name={sellerSender?.nameCustomer}
                                                                facebookId={sellerSender?.facebookId}
                                                                size={29}
                                                            />
                                                        </a>
                                                    </div>
                                                </InputGroup>
                                            </Col>
                                            <Col md={4} xs={0}></Col>
                                            <Col md={8} xs={12}>
                                                <CreatableSelect
                                                    isMulti
                                                    styles={customSelectStyles}
                                                    placeholder="Nhập số điện thoại rồi Enter"
                                                    value={input.sellerPhone.map(p => ({
                                                        label: p,
                                                        value: p,
                                                    }))}
                                                    onInputChange={value => {
                                                        return value.replace(/[^0-9]/g, "");
                                                    }}
                                                    onChange={selected =>
                                                        setInput({
                                                            ...input,
                                                            sellerPhone: selected ? selected.map(i => i.value) : [],
                                                        })
                                                    }
                                                    formatCreateLabel={input => `Thêm số: ${input}`}
                                                    noOptionsMessage={() => "Nhập số rồi nhấn Enter"}
                                                />
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Tags bên bán</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <Select
                                                    isMulti
                                                    options={tags}
                                                    styles={customStyles}
                                                    value={input.sellerTags}
                                                    onChange={value => setInput({ ...input, sellerTags: value })}
                                                    placeholder="Tags ..."
                                                    components={{ DropdownIndicator, ClearIndicator, IndicatorSeparator }}
                                                />
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Ghi chú nội bộ</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <InputGroup className="mb-2">
                                                    <Input
                                                        type="text"
                                                        name="sellerInternalNote"
                                                        id="sellerInternalNote"
                                                        value={sellerInternalNote}
                                                        onChange={e => {
                                                            setSellerInternalNote(e.target.value);
                                                        }}
                                                        onKeyDown={e => e.key === "Enter" && handleAddSellerInternalNote()}
                                                    />
                                                    <button className="input-group-text" onClick={handleAddSellerInternalNote}>
                                                        <svg
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            height={19}
                                                            viewBox="0 0 56 56"
                                                            width={19}
                                                            fill="#545cd8">
                                                            <path d="m47.7928 9.5547c-1.2187 0-2.0859.8437-2.0859 2.0625 0 .8438.0469 1.5938.0469 2.7187 0 8.6953-3 12.2344-11.625 12.2344h-16.1485l-5.7656.3516 7.8985-7.2422 5.2031-5.2969c.375-.375.5859-.914.5859-1.4766 0-1.1718-.914-2.0156-2.0625-2.0156-.5625 0-1.0547.1875-1.5234.6328l-15.586 15.5625c-.4687.4453-.7265 1.0078-.7265 1.5703 0 .586.2578 1.125.7265 1.5938l15.5157 15.4922c.539.4922 1.0312.7031 1.5937.7031 1.1485 0 2.0625-.8437 2.0625-2.0156 0-.5625-.2109-1.1016-.5859-1.5l-5.2031-5.2969-7.875-7.1953 5.7421.3281h16.3594c11.1328 0 15.6565-4.875 15.6565-16.2187 0-1.3828-.047-2.5313-.1877-3.2578-.2112-.9376-.7733-1.7344-2.0157-1.7344z" />
                                                        </svg>
                                                    </button>
                                                </InputGroup>
                                                <ListGroup>
                                                    {input.sellerInternalNotes?.map((item, index) => (
                                                        <ListGroupItem key={index}>
                                                            <div className="todo-indicator bg-warning" />
                                                            <div className="widget-content p-0">
                                                                <div className="widget-content-wrapper">
                                                                    <div className="widget-content-left">
                                                                        <div className="widget-heading">{item}</div>
                                                                    </div>
                                                                    <div className="widget-content-right">
                                                                        <Button
                                                                            className="border-0 btn-transition"
                                                                            outline
                                                                            color="danger"
                                                                            onClick={() => {
                                                                                handleDeleteSellerInternalNote(item);
                                                                            }}>
                                                                            <FontAwesomeIcon icon={faTrashAlt} />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </ListGroupItem>
                                                    ))}
                                                </ListGroup>
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Box mã hóa?</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <Input
                                                    id="isEncrypted"
                                                    type="checkbox"
                                                    checked={input.isEncrypted}
                                                    className="me-3"
                                                    onChange={() =>
                                                        setInput({
                                                            ...input,
                                                            isEncrypted: !input.isEncrypted,
                                                        })
                                                    }
                                                />
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Số giao dịch thành công</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <p>
                                                    {box.transactions.filter(item => item.status === 2 || item.status === 8).length}/
                                                    {box.transactions.length}
                                                </p>
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Thời gian tạo</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <p>{formatDate(box.createdAt)}</p>
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Số tiền đã giao dịch</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <p className="fw-bold text-success">
                                                    {box.bills.reduce((sum, item) => sum + (item.status === 2 ? item.amount + item.bonus : 0), 0) /
                                                        cryptoNum}{" "}
                                                    USDT
                                                </p>
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Số tiền trong box</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <p className="fw-bold text-danger">
                                                    {box.amount / cryptoNum} USDT
                                                    <CopyToClipboard text={box.amount / cryptoNum}>
                                                        <button class="btn btn-success ms-1">
                                                            <FontAwesomeIcon icon={faCopy}></FontAwesomeIcon>
                                                        </button>
                                                    </CopyToClipboard>
                                                </p>
                                            </Col>
                                        </Row>
                                        <Row className="mb-3">
                                            <Col md={4} xs={12}>
                                                <Label>Tags của box</Label>
                                            </Col>
                                            <Col md={8} xs={12}>
                                                <Select
                                                    isMulti
                                                    options={tags}
                                                    styles={customStyles}
                                                    value={input.tags}
                                                    onChange={value => setInput({ ...input, tags: value })}
                                                    placeholder="Tags ..."
                                                    components={{ DropdownIndicator, ClearIndicator, IndicatorSeparator }}
                                                />
                                            </Col>
                                        </Row>
                                    </Col>
                                </Row>
                                <p className="m-0 fst-italic fw-bold">* Nếu người dùng không xác định, hãy điền 1 với bên mua, 2 với bên bán.</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
                <SweetAlert title={error.errorMsg} show={error.alert} type="error" onConfirm={() => setError({ alert: false, errorMsg: "" })} />
            </Container>
        </>
    );
};

export default CryptoBoxDetail;

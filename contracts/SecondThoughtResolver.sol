// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// ENS resolver for SecondThought names.
/// - admin (the server) can write every record.
/// - a per-name FRIEND can only write text keys that start with "secondthought.approval.".
/// Owner/resolver changes live in the ENS registry / NameWrapper, which the friend does not own.
contract SecondThoughtResolver {
    string public constant APPROVAL_PREFIX = "secondthought.approval.";

    address public admin;
    mapping(bytes32 => address) public friendOf;
    mapping(bytes32 => mapping(string => string)) private texts;
    mapping(bytes32 => mapping(uint256 => bytes)) private addrs;

    event TextChanged(bytes32 indexed node, string indexed indexedKey, string key, string value);
    event AddressChanged(bytes32 indexed node, uint256 coinType, bytes newAddress);
    event AddrChanged(bytes32 indexed node, address a);
    event FriendChanged(bytes32 indexed node, address indexed friend);
    event AdminChanged(address indexed admin);

    error NotAuthorised();

    constructor() {
        admin = msg.sender;
        emit AdminChanged(msg.sender);
    }

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAuthorised();
        _;
    }

    function setAdmin(address a) external onlyAdmin {
        admin = a;
        emit AdminChanged(a);
    }

    function setFriend(bytes32 node, address friend) external onlyAdmin {
        friendOf[node] = friend;
        emit FriendChanged(node, friend);
    }

    function isApprovalKey(string memory key) public pure returns (bool) {
        bytes memory k = bytes(key);
        bytes memory p = bytes(APPROVAL_PREFIX);
        if (k.length <= p.length) return false;
        for (uint256 i = 0; i < p.length; i++) if (k[i] != p[i]) return false;
        return true;
    }

    function setText(bytes32 node, string calldata key, string calldata value) external {
        if (msg.sender != admin) {
            if (msg.sender != friendOf[node] || friendOf[node] == address(0) || !isApprovalKey(key)) revert NotAuthorised();
        }
        texts[node][key] = value;
        emit TextChanged(node, key, key, value);
    }

    function text(bytes32 node, string calldata key) external view returns (string memory) {
        return texts[node][key];
    }

    function setAddr(bytes32 node, uint256 coinType, bytes calldata a) external onlyAdmin {
        addrs[node][coinType] = a;
        emit AddressChanged(node, coinType, a);
        if (coinType == 60) emit AddrChanged(node, address(bytes20(a)));
    }

    function addr(bytes32 node) external view returns (address payable) {
        bytes memory a = addrs[node][60];
        if (a.length != 20) return payable(address(0));
        return payable(address(bytes20(a)));
    }

    function addr(bytes32 node, uint256 coinType) external view returns (bytes memory) {
        return addrs[node][coinType];
    }

    /// Batch several writes; each runs with the caller's own permissions.
    function multicall(bytes[] calldata data) external returns (bytes[] memory results) {
        results = new bytes[](data.length);
        for (uint256 i = 0; i < data.length; i++) {
            (bool ok, bytes memory ret) = address(this).delegatecall(data[i]);
            if (!ok) {
                assembly { revert(add(ret, 32), mload(ret)) }
            }
            results[i] = ret;
        }
    }

    function supportsInterface(bytes4 id) external pure returns (bool) {
        return id == 0x01ffc9a7 || id == 0x3b3b57de || id == 0xf1cb7e06 || id == 0x59d1d43c || id == 0xac9650d8;
    }
}

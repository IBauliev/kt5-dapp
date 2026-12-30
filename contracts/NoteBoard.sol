// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title NoteBoard — простейшая децентрализованная доска заметок
/// @notice Любой пользователь может добавить заметку, все заметки хранятся в блокчейне.
contract NoteBoard {
    struct Note {
        address author;
        string text;
        uint256 timestamp;
    }

    Note[] private notes;

    event NoteAdded(uint256 indexed id, address indexed author, string text, uint256 timestamp);

    /// @notice Добавить заметку (1..280 байт текста)
    function addNote(string calldata text) external {
        require(bytes(text).length > 0, "Note is empty");
        require(bytes(text).length <= 280, "Note is too long");
        notes.push(Note(msg.sender, text, block.timestamp));
        emit NoteAdded(notes.length - 1, msg.sender, text, block.timestamp);
    }

    /// @notice Получить все заметки
    function getNotes() external view returns (Note[] memory) {
        return notes;
    }

    /// @notice Получить одну заметку по номеру
    function getNote(uint256 id) external view returns (Note memory) {
        require(id < notes.length, "No such note");
        return notes[id];
    }

    /// @notice Количество заметок
    function totalNotes() external view returns (uint256) {
        return notes.length;
    }
}

import '@testing-library/jest-dom';

// Mock matchMedia for react-bootstrap
window.matchMedia = window.matchMedia || function () {
    return {
        matches: false,
        addListener: function () { },
        removeListener: function () { }
    };
};

// Mock ScrollIntoView (if needed)
Element.prototype.scrollIntoView = function () { };

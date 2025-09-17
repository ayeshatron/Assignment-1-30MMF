// smooth scroll to top when i click the home button
document.getElementById('home-btn').addEventListener('click', function(e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

// --- campus map zoom feature ---

// get references to the campus map image and zoom popup
const campusImg = document.getElementById('campus-map-img');
const zoomPopup = document.getElementById('map-zoom-popup');

// show zoom popup when i hover over the campus map image
campusImg.addEventListener('mouseenter', function(e) {
    zoomPopup.style.display = 'block';
});

// optional: keep popup nicely positioned while mouse moves on image
campusImg.addEventListener('mousemove', function(e) {
    const rect = campusImg.getBoundingClientRect();
    const y = e.clientY - rect.top;
    if (window.innerWidth < 900) {
        zoomPopup.style.top = "calc(100% + 10px)";
    } else {
        zoomPopup.style.top = "12%";
    }
});

// hide zoom popup when mouse leaves the campus map image
campusImg.addEventListener('mouseleave', function() {
    zoomPopup.style.display = 'none';
});

// --- discussion board scripts ---

// grab elements from dom for discussion input and display
const input = document.getElementById('identity-input');
const button = document.getElementById('submit-identity');
const answersDiv = document.getElementById('identity-answers');

// my comments data array, holds all comments and replies
let commentsData = [];

// save comments and replies to localstorage for persistence
function saveCommentsData() {
    localStorage.setItem('discussionCommentsData', JSON.stringify(commentsData));
}

// load saved comments from localstorage, or start fresh if none
function loadCommentsData() {
    const saved = localStorage.getItem('discussionCommentsData');
    if (saved) {
        commentsData = JSON.parse(saved);
    } else {
        commentsData = [];
    }
}

// function creates html elements for one comment and all its replies recursively
function createCommentNode(commentObj) {
    const container = document.createElement('div');
    container.classList.add('comment-container');

    // paragraph holding the comment text
    const textPara = document.createElement('p');
    textPara.classList.add('comment-text');
    textPara.textContent = commentObj.text;
    container.appendChild(textPara);

    // container for edit/delete/reply buttons
    const btnContainer = document.createElement('div');
    btnContainer.classList.add('comment-btns');

    // edit button toggles text editing
    const editBtn = document.createElement('button');
    editBtn.textContent = 'edit';
    btnContainer.appendChild(editBtn);

    // delete button removes this comment or reply
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'delete';
    btnContainer.appendChild(deleteBtn);

    // reply button toggles reply input form
    const replyBtn = document.createElement('button');
    replyBtn.textContent = 'reply';
    btnContainer.appendChild(replyBtn);

    container.appendChild(btnContainer);

    // hidden container for reply input elements
    const replyInputContainer = document.createElement('div');
    replyInputContainer.classList.add('reply-input-container');
    replyInputContainer.style.display = 'none';

    const replyInput = document.createElement('input');
    replyInput.type = 'text';
    replyInput.placeholder = 'write a reply...';
    replyInput.classList.add('reply-input');

    const replySubmitBtn = document.createElement('button');
    replySubmitBtn.textContent = 'submit';

    replyInputContainer.appendChild(replyInput);
    replyInputContainer.appendChild(replySubmitBtn);
    container.appendChild(replyInputContainer);

    // container to hold all reply comments inside this comment
    const repliesDiv = document.createElement('div');
    repliesDiv.classList.add('replies-container');
    container.appendChild(repliesDiv);

    // keep track if comment is currently being edited
    let inEditMode = false;
    editBtn.addEventListener('click', () => {
        if (!inEditMode) {
            // swap text paragraph for input box for editing
            const inputEdit = document.createElement('input');
            inputEdit.value = textPara.textContent;
            inputEdit.classList.add('edit-input');
            container.replaceChild(inputEdit, textPara);
            editBtn.textContent = 'save';
            inEditMode = true;
        } else {
            // save edited text back into comment
            const inputEdit = container.querySelector('.edit-input');
            const newText = inputEdit.value.trim();
            if (newText.length > 0) {
                commentObj.text = newText;
                textPara.textContent = newText;
                container.replaceChild(textPara, inputEdit);
                saveCommentsData(); // persist edit
            }
            editBtn.textContent = 'edit';
            inEditMode = false;
        }
    });

    // delete comment or reply from data and refresh display after confirm
    deleteBtn.addEventListener('click', () => {
        function removeComment(data, id) {
            for (let i = 0; i < data.length; i++) {
                if (data[i].id === id) {
                    data.splice(i, 1);
                    return true;
                }
                if (data[i].replies && data[i].replies.length > 0) {
                    if (removeComment(data[i].replies, id)) return true;
                }
            }
            return false;
        }
        if (confirm('delete this comment?')) {
            removeComment(commentsData, commentObj.id);
            saveCommentsData();
            renderAllComments();
        }
    });

    // show/hide reply input box when reply button clicked
    replyBtn.addEventListener('click', () => {
        if (replyInputContainer.style.display === 'none') {
            replyInputContainer.style.display = 'block';
            replyInput.focus();
        } else {
            replyInputContainer.style.display = 'none';
        }
    });

    // submit new reply to this comment, update data and display
    replySubmitBtn.addEventListener('click', () => {
        const replyText = replyInput.value.trim();
        if (replyText.length > 0) {
            const replyObj = {
                id: generateId(),
                text: replyText,
                replies: []
            };
            if (!commentObj.replies) commentObj.replies = [];
            commentObj.replies.push(replyObj);
            saveCommentsData();
            renderAllComments();
        }
    });

    // allow enter key to submit reply too
    replyInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            replySubmitBtn.click();
        }
    });

    // render all replies inside this comment recursively
    if (commentObj.replies && commentObj.replies.length > 0) {
        commentObj.replies.forEach(reply => {
            const replyNode = createCommentNode(reply);
            repliesDiv.appendChild(replyNode);
        });
    }

    return container;
}

// helper to generate unique id for each comment/reply
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// re-render all comments on the page in order
function renderAllComments() {
    answersDiv.innerHTML = '';
    commentsData.forEach(comment => {
        const node = createCommentNode(comment);
        answersDiv.appendChild(node);
    });
}

// event listener for submit button on new comment input box
button.addEventListener('click', () => {
    const text = input.value.trim();
    if (text.length > 0) {
        const newComment = {
            id: generateId(),
            text: text,
            replies: []
        };
        commentsData.push(newComment);
        input.value = ''; // clear input box for next comment
        saveCommentsData(); // save to localstorage
        renderAllComments(); // update display
    }
});

// initialize and load saved comments once dom content fully loads
window.addEventListener('DOMContentLoaded', () => {
    loadCommentsData();
    renderAllComments();
});

/**
 * Given a js file object representing a jpg or png image, such as one taken
 * from a html file input element, return a promise which resolves to the file
 * data as a data url.
 * More info:
 *   https://developer.mozilla.org/en-US/docs/Web/API/File
 *   https://developer.mozilla.org/en-US/docs/Web/API/FileReader
 *   https://developer.mozilla.org/en-US/docs/Web/HTTP/Basics_of_HTTP/Data_URIs
 * 
 * Example Usage:
 *   const file = document.querySelector('input[type="file"]').files[0];
 *   console.log(fileToDataUrl(file));
 * @param {File} file The file to be read.
 * @return {Promise<string>} Promise which resolves to the file as a data url.
 */
export function fileToDataUrl(file) {

    if (!file) return Promise.resolve(null)

    const validFileTypes = [ 'image/jpeg', 'image/png', 'image/jpg' ]
    const valid = validFileTypes.find(type => type === file.type);
    // Bad data, let's walk away.
    if (!valid) {
        throw Error('provided file is not a png, jpg or jpeg image.');
    }
    
    const reader = new FileReader();
    const dataUrlPromise = new Promise((resolve,reject) => {
        reader.onerror = reject;
        reader.onload = () => resolve(reader.result);
    });
    reader.readAsDataURL(file);
    return dataUrlPromise;
}



// fixDaDamnTime parses an ISO date string and returns formatted date and time strings
export function fixDaDamnTime(isoDateString) {
    const date = new Date(isoDateString)

    const year = date.getFullYear()
    const month = date.getMonth() + 1 
    const day = date.getDate()
    const hours = date.getUTCHours() 
    const minutes = date.getUTCMinutes()

    const monthPadded = month.toString().padStart(2, '0')
    const dayPadded = day.toString().padStart(2, '0')
    const hoursPadded = hours.toString().padStart(2, '0')
    const minutesPadded = minutes.toString().padStart(2, '0')

    const formattedDate = `${dayPadded}-${monthPadded}-${year}`
    const formattedTime = `${hoursPadded}:${minutesPadded}`

    return {"date":formattedDate, "time": formattedTime}
}


// makeCardBody creates a thread display card with title, content, and creator info
export function makeCardBody (cardHTMLDict, userId, likes){

    let div = document.createElement('div')
    div.setAttribute('class', 'card')
    div.setAttribute('id', cardHTMLDict.threadId)
    div.setAttribute('value', cardHTMLDict.threadId)

    let divCardBody = document.createElement('div')

    divCardBody.setAttribute('class', 'card-body')

    let titleLink = document.createElement('a')

    titleLink.setAttribute('id', 'title')
    
    titleLink.setAttribute('href', '#')
    titleLink.setAttribute('data-toggle', 'collapse')
    titleLink.setAttribute('data-target', '.forum-content')
    
    
    titleLink.className = 'text-body'
    titleLink.textContent = cardHTMLDict.threadTitle

    let threadContentP = document.createElement('p')
    threadContentP.className = 'text-secondary'
    threadContentP.setAttribute('id', 'thread-content')


    threadContentP.textContent = cardHTMLDict.threadContent

    let userInfoP = document.createElement('p')
    userInfoP.className = 'text-muted'

    let userLink = document.createElement('a')
    userLink.setAttribute('href', '#')
    userLink.setAttribute('class', 'card-creatorId')
    userLink.setAttribute('id', `${userId}`)
    userLink.textContent = cardHTMLDict.userJson.name

    let postedSpan = document.createElement('span')
    postedSpan.textContent = ' posted on '

    let dateSpan = document.createElement('span')
    dateSpan.className = 'text-secondary font-weight-bold'
    dateSpan.textContent = cardHTMLDict.created.date

    let divLike = document.createElement('div')
    divLike.classList.add('comm-like-box')
    divLike.setAttribute('id', 'comm-like-box')


    let divHeart = document.createElement('div')
    divHeart.classList.add('heart-icon-comm')
    divHeart.textContent = '❤️'

    let divLikeCount = document.createElement('div')
    divLikeCount.classList.add('likes-count-comm')
    divLikeCount.setAttribute('id', 'likes-count-card')
    divLikeCount.textContent = `${likes}`

    divLike.appendChild(divHeart)
    divLike.appendChild(divLikeCount)

    userInfoP.appendChild(userLink)
    userInfoP.appendChild(postedSpan)
    userInfoP.appendChild(dateSpan)
    userInfoP.appendChild(divLike)

    divCardBody.appendChild(titleLink)
    divCardBody.appendChild(threadContentP)
    divCardBody.appendChild(userInfoP)
    div.appendChild(divCardBody)
    

    return div
}

// makeQsHTML generates HTML for a thread's question including title and content
export function makeQsHTML(QsHTMLDict) {

    const threadQElement = document.getElementById('thread-Q')
    threadQElement.textContent = ''

    const h2 = document.createElement('h2')
    h2.className = 'title mt-4'
    h2.setAttribute('id', 'title')
    h2.textContent = QsHTMLDict.threadTitle

    const span = document.createElement('span')
    span.className = 'thread-id'
    span.textContent = `#${QsHTMLDict.threadId}`


    h2.appendChild(span)

    const aCreator = document.createElement('a')
    aCreator.setAttribute('href', '#')
    aCreator.setAttribute('id', `${QsHTMLDict.userJson.id}`)


    aCreator.className = 'creator-id'
    aCreator.textContent = QsHTMLDict.userJson.name

    const preContent = document.createElement('pre')
    
    preContent.className = 'display-thread-content'
    preContent.textContent = QsHTMLDict.threadContent

    threadQElement.appendChild(h2)
    threadQElement.appendChild(aCreator)
    threadQElement.appendChild(preContent)
}


// makeAsHTML sets up a section to display the number of comments a thread has received
export function makeAsHTML(numComments) {

    const answersElement = document.getElementById('thread-As');
    while (answersElement.firstChild) {
        answersElement.removeChild(answersElement.firstChild);
    }

    const h4 = document.createElement('h4');
    h4.classList.add('title', 'mt-5');
    h4.setAttribute('id', 'answer-title');
    h4.textContent = `Answers: ${numComments}`;

    answersElement.appendChild(h4);
}

// updateCardHTML updates a thread card's title and content on the webpage
export function updateCardHTML(threadId, title, content){

    const cardElement = document.getElementById(threadId)
   

    cardElement.querySelector('#title').innerText = title
    cardElement.querySelector('#thread-content').innerText = content

  

}

// timeSinceCommented creates the value for how long ago a comment was posted
function timeSinceCommented (commentDateTime) {

    const now = new Date()
    const commentDate = new Date(commentDateTime)

    const differenceInSeconds = Math.floor((now - commentDate) / 1000)
    let timeAgo = ''

    if (differenceInSeconds < 60) {
        timeAgo = 'Just now'
    } 
    
    else if (differenceInSeconds < 3600) {
        const minutes = Math.floor(differenceInSeconds / 60)
        timeAgo = `${minutes} minute(s) ago`
    } 
    
    
    else if (differenceInSeconds < 86400) {
        const hours = Math.floor(differenceInSeconds / 3600)
        timeAgo = `${hours} hour(s) ago`
    } 
    
    else if (differenceInSeconds < 604800) { 
        const days = Math.floor(differenceInSeconds / 86400)
        timeAgo = `${days} day(s) ago`
    } 
    else {
        const weeks = Math.floor(differenceInSeconds / 604800)
        timeAgo = `${weeks} week(s) ago`
    }

    return `${timeAgo}`
}

// makeCommentHTML constructs HTML for displaying a comment with user info and content
export function makeCommentHTML(commentJson, userJson, currentUser) {

    let parentCommentId = commentJson.parentCommentId
    let commentContent = commentJson.content
    let commentId = commentJson.id
    let indent = parentCommentId !== null ? 4 : 0

    let div = document.createElement('div')

    div.setAttribute('class', `comment ml-${indent}`)
    div.setAttribute('id', commentId)

    let divCommentorContainer = document.createElement('div')
    divCommentorContainer.classList.add('commentor-container')

    let imgAvatar = undefined

    if (userJson.image) {
        imgAvatar = document.createElement('img')
        imgAvatar.src = userJson.image 
        imgAvatar.classList.add('commentor-avatar')
    }
    else {
        console.log('shalom')
        imgAvatar = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        imgAvatar.setAttribute('viewBox', '0 0 338 287')
        imgAvatar.classList.add('commentor-avatar')
        const pathElement = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        pathElement.setAttribute('fill', '#DDD')
        pathElement.setAttribute('d', 'm169,.5a169,169 0 1,0 2,0zm0,86a76,76 0 1,1-2,0zM57,287q27-35 67-35h92q40,0 67,35a164,164 0 0,1-226,0')
        imgAvatar.appendChild(pathElement)
    }

    

    let aCommentorId = document.createElement('a')
    aCommentorId.setAttribute('href', '#')
    aCommentorId.setAttribute('id', `${userJson.id}`)
    aCommentorId.classList.add('commentor-id')
    aCommentorId.innerText = userJson.name

    let spanTimeSinceCommented  = document.createElement('span')
    spanTimeSinceCommented.classList.add('time-ago')
    spanTimeSinceCommented.innerText = 'posted -' + timeSinceCommented(commentJson.createdAt)

    
    divCommentorContainer.appendChild(imgAvatar)
    divCommentorContainer.appendChild(aCommentorId)
    divCommentorContainer.appendChild(spanTimeSinceCommented)
    




    let preDisplayThreadContent = document.createElement('pre')
    preDisplayThreadContent.classList.add('display-thread-content', 'mt-2', 'mb-2')
    preDisplayThreadContent.textContent = commentContent

    let divRLE = document.createElement('div')
    let aReply = document.createElement('a')
    let aLike = document.createElement('a')
    let aEdit = document.createElement('a')
    let aDel = document.createElement('a')
    let divLike = document.createElement('div')


    aReply.href = '#'
    aReply.classList.add('reply')
    aReply.setAttribute('id', `reply-${commentId}`)
    aReply.textContent = 'Reply'
    divRLE.appendChild(aReply)

    aLike.href = '#'
    aLike.classList.add('like-comment')
    aLike.setAttribute('id', 'like-comment')
    if (commentJson.likes.includes(currentUser)) aLike.textContent = 'Unlike'
    else aLike.textContent = 'Like'
    divRLE.appendChild(aLike)

    aEdit.href = '#'
    aEdit.classList.add('edit-comment')
    aEdit.setAttribute('id', 'edit-comment')
    aEdit.textContent = 'Edit'
    divRLE.appendChild(aEdit)

    aDel.href = '#'
    aDel.classList.add('delete-comment')
    aDel.setAttribute('id', 'delete-comment')
    aDel.textContent = 'Delete'
    divRLE.appendChild(aDel)

    divLike.classList.add('comm-like-box')
    divLike.setAttribute('id', 'comm-like-box')


    let divHeart = document.createElement('div')
    divHeart.classList.add('heart-icon-comm')
    divHeart.textContent = '❤️'

    let divLikeCount = document.createElement('div')
    divLikeCount.classList.add('likes-count-comm')
    divLikeCount.setAttribute('id', 'likes-count-comm')
    divLikeCount.textContent = `${commentJson.likes.length}`

    divLike.appendChild(divHeart)
    divLike.appendChild(divLikeCount)
    divRLE.appendChild(divLike)

    let divReplyDiv = document.createElement('div')

    divReplyDiv.classList.add('reply-div')
    divReplyDiv.setAttribute('id', `reply-div-${commentId}`)
    divReplyDiv.style.display = 'none'

    let textareaReplyBox = document.createElement('textarea')
    textareaReplyBox.classList.add('reply-box')
    textareaReplyBox.setAttribute('id', `reply-box-${commentId}`)
    textareaReplyBox.setAttribute('placeholder', 'Write a comment...')
    textareaReplyBox.setAttribute('rows', '3')

    let buttonPostReply = document.createElement('button')

    buttonPostReply.setAttribute('type', 'button')
    buttonPostReply.classList.add('btn', 'btn-lg', 'btn-primary', 'mt-2', 'post-reply-btn')
    buttonPostReply.setAttribute('data-parent-id', commentId)
    buttonPostReply.textContent = 'Reply'

    divReplyDiv.appendChild(textareaReplyBox)
    divReplyDiv.appendChild(buttonPostReply)

    let divEditDiv = document.createElement('div')

    divEditDiv.classList.add('comm-edit-div')
    divEditDiv.setAttribute('id', `comm-edit-div-${commentId}`)
    divEditDiv.style.display = 'none'


    let textareaEditBox = document.createElement('textarea')
    textareaEditBox.classList.add('comm-edit-box')
    textareaEditBox.setAttribute('id', `comm-edit-box-${commentId}`)
    textareaEditBox.setAttribute('placeholder', 'Write a comment...')
    textareaEditBox.setAttribute('rows', '3')
    textareaEditBox.textContent = `${commentContent}`

    let buttonPostEdit = document.createElement('button')

    buttonPostEdit.setAttribute('type', 'button')
    buttonPostEdit.classList.add('btn', 'btn-lg', 'btn-primary', 'mt-2', 'post-reply-btn')
    buttonPostEdit.setAttribute('data-parent-id', commentId)
    buttonPostEdit.textContent = 'Edit'

    divEditDiv.appendChild(textareaEditBox)
    divEditDiv.appendChild(buttonPostEdit)

    


    div.appendChild(divCommentorContainer)
    div.appendChild(preDisplayThreadContent)
    div.appendChild(divRLE)
    div.appendChild(divReplyDiv)
    div.appendChild(divEditDiv)




    if (parentCommentId === null) {
        document.getElementById('thread-As').appendChild(div)
    } else {
        document.getElementById(parentCommentId).appendChild(div)
    }
}

// populateProfile fills in user profile details and displays an update button if applicable
export function populateProfile(isCurrentUser, isAdmin, userData) {

    const profileBody = document.getElementById('profile-body')
    const currentBody = document.getElementById('profile-container')


    const profileContainer = document.createElement('div')
    profileContainer.className = 'profile-container'
    profileContainer.id = 'profile-container'

    const imgNameIdAdm = document.createElement('div')
    imgNameIdAdm.className = 'img-name-id-adm'
    imgNameIdAdm.id = 'img-name-id-adm'

    const profileImgContainer = document.createElement('div')
    profileImgContainer.className = 'profile-img-container'
    profileImgContainer.id = 'profile-img-container'

    if (userData.image !== null && userData !== undefined) {
        const img = new Image()
        img.src = userData.image
        profileImgContainer.appendChild(img)
    } 
    
    else {
        const svgElement = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        svgElement.setAttribute('viewBox', '0 0 338 287')
        svgElement.setAttribute('id', 'svg-img')
        const pathElement = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        pathElement.setAttribute('fill', '#DDD')
        pathElement.setAttribute('d', 'm169,.5a169,169 0 1,0 2,0zm0,86a76,76 0 1,1-2,0zM57,287q27-35 67-35h92q40,0 67,35a164,164 0 0,1-226,0')
        svgElement.appendChild(pathElement);
        profileImgContainer.appendChild(svgElement)
    }

    const profileDets = document.createElement('div')
    profileDets.className = 'profile-dets'
    profileDets.id = 'profile-dets'

    const h2Name = document.createElement('h2')
    h2Name.className = 'profile-name'
    h2Name.id = 'profile-name'
    h2Name.textContent = userData.name || 'Name'

    const pId = document.createElement('p')

    if (isCurrentUser || isAdmin){
        pId.className = 'profile-id'
        pId.id = 'profile-id'
        pId.textContent = `#${userData.id}`
    }
    

    const pEmail = document.createElement('p')
    pEmail.className = 'profile-email mt-3'
    pEmail.id = 'profile-email'
    pEmail.textContent = `Email: ${userData.email}`

    let admin = undefined

    if (isAdmin) {
        admin = document.createElement('div')
        admin.className = 'profile-admin'
        
        const roleSelectLabel = document.createElement('label')
        roleSelectLabel.for = 'role-select'
        roleSelectLabel.textContent = 'Role: '
        admin.appendChild(roleSelectLabel)

        const roleSelectDropdown = document.createElement('select')
        roleSelectDropdown.id = 'role-select'
        roleSelectDropdown.name = 'role-select'

        const userOption = document.createElement('option')
        userOption.value = 'user'
        userOption.textContent = 'User'
        roleSelectDropdown.appendChild(userOption)

        const adminOption = document.createElement('option')
        adminOption.value = 'admin'
        adminOption.textContent = 'Admin'
        roleSelectDropdown.appendChild(adminOption)

        if (userData.admin) 
        roleSelectDropdown.value = 'admin'
        
        else 
        roleSelectDropdown.value = 'user'
     
        admin.appendChild(roleSelectDropdown)

        const updateRoleButton = document.createElement('button')
        updateRoleButton.textContent = 'Update'
        updateRoleButton.className = 'btn btn-primary ml-3'
        updateRoleButton.id = 'update-role'

        admin.appendChild(updateRoleButton)
        profileDets.appendChild(admin)
    }

    else {
        admin = document.createElement('p')
        admin.className = 'profile-admin'
        admin.id = 'profile-admin'
        admin.textContent = `Role: ${userData.admin ? 'Admin' : 'User'}`
    }
    

    const updateBtnContainer = document.createElement('div')

    if (isCurrentUser){
        
        updateBtnContainer.className = 'update-btn-container'
        updateBtnContainer.id = 'update-btn-container'

        const inputUpdate = document.createElement('input')
        inputUpdate.type = 'button'
        inputUpdate.className = 'btn btn-primary mt-5'
        inputUpdate.id = 'update-profile'
        inputUpdate.name = 'update-profile'
        inputUpdate.value = 'Update'
        updateBtnContainer.appendChild(inputUpdate)
    }

    const header = document.createElement('h2')
    header.className = 'mt-5'
    header.innerText = 'User Threads:'
    

    

    profileDets.appendChild(h2Name)
    profileDets.appendChild(pId)
    profileDets.appendChild(pEmail)
    profileDets.appendChild(admin)
    profileDets.appendChild(updateBtnContainer)

    imgNameIdAdm.appendChild(profileImgContainer)
    imgNameIdAdm.appendChild(profileDets)

    profileContainer.appendChild(imgNameIdAdm)
    profileContainer.appendChild(header)

    if (currentBody) profileBody.removeChild(currentBody)
    profileBody.appendChild(profileContainer)
    

}

// makeUserThreads creates a summary view of a user's threads highlighting titles and engagement
export function makeUserThreads(threadData, commentData) {

    const profileBody = document.getElementById('profile-container')





    const userThreads = document.createElement('div')
    userThreads.className = 'user-threads'
    userThreads.id = 'user-threads'


    const card = document.createElement('div')
    card.className = 'card'

    const cardBody = document.createElement('div')
    cardBody.className = 'card-body'

    const mediaItem = document.createElement('div')
    mediaItem.className = 'media forum-item'

    const mediaBody = document.createElement('div')
    mediaBody.className = 'media-body'



    const heading = document.createElement('h6')
    const headingLink = document.createElement('a')
    headingLink.href = "#"
    headingLink.setAttribute('data-toggle', 'collapse')
    headingLink.setAttribute('data-target', '.forum-content')
    headingLink.className = 'text-body'
    headingLink.textContent = threadData.title
    heading.appendChild(headingLink)





    const paragraph = document.createElement('p')
    paragraph.className = 'text-secondary mb-1'
    paragraph.textContent = threadData.content.slice(0, 120) + '...'

    const likeBox = document.createElement('div')
    likeBox.className = 'profile-like-box'
    likeBox.id = 'profile-like-box'



    const heartIcon = document.createElement('div')
    heartIcon.className = 'heart-icon-comm'
    heartIcon.textContent = '❤️'

    const commentIcon = document.createElement('div')
    commentIcon.className = 'heart-icon-comm ml-3'
    commentIcon.textContent = '💬'



    const likesCount = document.createElement('div')
    likesCount.className = 'likes-count-comm'
    likesCount.id = 'likes-count-comm'
    likesCount.textContent = `${threadData.likes.length}`




    const commentCount = document.createElement('div')
    commentCount.className = 'likes-count-comm'
    commentCount.id = 'likes-count-comm'
    commentCount.textContent = `${commentData.length}`



    likeBox.appendChild(heartIcon)
    likeBox.appendChild(likesCount)
    likeBox.appendChild(commentIcon)
    likeBox.appendChild(commentCount)

    mediaBody.appendChild(heading)
    mediaBody.appendChild(paragraph)
    mediaBody.appendChild(likeBox)

    mediaItem.appendChild(mediaBody)

    cardBody.appendChild(mediaItem)

    card.appendChild(cardBody)

    userThreads.appendChild(card)

    profileBody.appendChild(userThreads)
}


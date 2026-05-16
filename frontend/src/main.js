import { BACKEND_PORT } from './config.js'
// A helper you may want to use when uploading new images to the server.
import 
{ fileToDataUrl,
fixDaDamnTime,
makeCardBody,
makeQsHTML,
makeAsHTML,
updateCardHTML,
makeCommentHTML,
populateProfile,
makeUserThreads
} from './helpers.js'


const register = document.getElementById('register')
const back = document.getElementById('back')
const regSubmit = document.getElementById('reg-submit')
const logSubmit = document.getElementById('log-submit')
const errorClose = document.getElementById('closeBtn')
const errorCloseIcon = document.querySelector('.closeIcon')
const logOutBtn = document.getElementById('logout')
const newThreadBtn = document.getElementById('new-threadBtn')
const post = document.getElementById('post')
const cardsPrnt = document.getElementById('inner-main-cards')
const edit = document.getElementById('edit')
const editSbmt = document.getElementById('edit-submit')
const deleteBtn = document.getElementById('delete')
const likeBtn = document.getElementById('like')
const watchBtn = document.getElementById('watch')
const userBtn = document.getElementById('userBtn')
let commentBtn = document.getElementById('post-comment')
const AsInteract = document.getElementById('thread-As')
const exitProfileBtn = document.getElementById('exit-profile')
const saveProf = document.getElementById('save-profile-changes')

let openReplyBox = undefined
let openEditBox = undefined
let currentContentBlock = undefined
let currentThread = null
let initialLoad = true
let hasLiked = false
let isWatching = false
let userTok = ''
let userID = null
let isAdmin = false
var loaded = 15
let loading = false
let currentPage = 'login-page'
let pageHistory = []
let currentMain = 'forumn-body'
let previousPage = ''
let canEdit = false
let canDelete = false
let userImgStr = ''
let currentProfile = undefined


// Fetch API Function
function apiFetch(url, method, data = null, token = null) {
    const headers = {'Content-type': 'application/json'}
    if (token) headers['Authorization'] = token;
  
    const requestOptions = {
      method: method,
      headers: headers,
    }
  
    if (data) {
      requestOptions.body = JSON.stringify(data)
    }
  
    return fetch(url, requestOptions)
      .then(response => {
        if (!response.ok) {
            console.error('Network response was not ok')
        }
        return response.json()

      })
  }





//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
// --------------------------- Start Login and Register Stuff ----------------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------

function isEmpty(value) {
    return (value == null || (typeof value === "string" && value.trim().length === 0))
}

// Register User
// Builds the respective JSON to be sent to the API and POST this new user to the backend
// If this POST is sucessful, the user is taken back to the login page
function registerUser() {
    const regEmail = document.getElementById('reg-email').value
    const regPassword = document.getElementById('reg-password').value
    const regConfPass = document.getElementById('reg-conf-password').value
    const regName = document.getElementById('reg-name').value

    if (regPassword !== regConfPass) {
        document.getElementById('reg-password').style.borderColor = "red"
        document.getElementById('reg-conf-password').style.borderColor = "red"
        alert('Passwords do not match')
        return
    }

    const regArr = [regEmail, regPassword, regConfPass, regName]

    for (let i = 0; i < regArr.length; i++){
        if(isEmpty(regArr[i])){
            alert('Please fill in all fields')
            return 
        }
    }

    let registerDetails = {"email": regEmail, "password": regPassword, "name": regName}

    apiFetch('http://localhost:5005/auth/register', 'POST', registerDetails, null)
    .then(data => {
        if (data.error) {
            document.getElementById('error-message').innerText = data.error
            nextPage('error-page')
            return
        }
        nextPage('login-page')
        document.getElementById('reg-email').value = ''
        document.getElementById('reg-password').value = ''
        document.getElementById('reg-conf-password').value = ''
        document.getElementById('reg-name').value = ''
        console.log("DATA BELOW")
        console.log(data)
    })
    .catch(() => {
        console.error('Error registering in')
    })
}


// Login User
// Builds the respective JSON to be sent to the API and POST this new user to the backend
// If this POST is sucessful the user is taken to the dashboard page
// User data such as image, token, isAdmin, id etc are saved as global variables
// Next, 15 thread ID's are fetched. This is resolved then iterated through to obtain the threadData of each one
// After obtaining the thread data, this information is sorted, iterated through and inserted onto the page as html cards
function loginUser (){
    const logEmail = document.getElementById('log-email').value
    const logPassword = document.getElementById('log-password').value

    let loginDetails = {"email": logEmail, "password": logPassword}

   
    apiFetch('http://localhost:5005/auth/login', 'POST', loginDetails, null)
    .then(data => {
        if (data.error) {
            document.getElementById('error-message').innerText = data.error
            nextPage('error-page')
            return
        }
        console.log(data)
        nextPage('dashboard-page')
        back.style.display = 'none'
        logOutBtn.style.display = 'block'
        userTok = data.token
        userID = data.userId
        userBtn.style.display = 'block'

        return getUserData(userID)
    })
    .then(userData => {
        if (!userData) {
            console.error('Failed to fetch user data')
            return
        }

        isAdmin = userData.admin
        userImgStr = userData.image

        if (userImgStr !== null) {
            if (userBtn.firstChild){
                console.log('tryna remove')
                userBtn.querySelector('svg').style.display = 'none'
            }
            const img = new Image()
            img.src = userImgStr
            userBtn.appendChild(img)   
        }

        let prmsArr = [getThreadIds(0), getThreadIds(5), getThreadIds(10)]

        return Promise.all(prmsArr)
    })
    .then(threadIdsArr => {
        let threadIds = threadIdsArr.flat(1) 
        let prmsArr = []
        for(let i=0; i<threadIds.length; i++){
            prmsArr.push(getThreadData(threadIds[i]))
        }

        return Promise.all(prmsArr)
    })
    .then(threadData => {
        document.getElementById('log-email').value = ''
        document.getElementById('log-password').value = ''

        threadData.sort((a,b) => b.createdAt.localeCompare(a.createdAt)) 

        for(let i=0; i < threadData.length; i++){
            insertThread(threadData[i].id, false)
        }
        initialLoad = false

        

        document.getElementById('new-threadBtn').style.display = 'block'
        if (userBtn.childElementCount === 1){
            document.getElementById('svg-img').style.display = 'block'
        }

    })
    .catch(() => console.error('Error logging in'))

}

//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//---------------------------------------- End Login and Register Stuff -------------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------



//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//---------------------------------------- Start Making Thread Stuff ---------------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------


// Insert Thread
// This function inserts thread cards into the frontend
// Since i made a bunch of functions initially with async and await, ive had to implement a callback parameter such that when there is a new post, the card information is availabe for displayThread (see postThread())
// The setTimeout is being used in the case that when a user has scrolled to the bottom of inner-main-card, new threads are inserted/appended in a delayed manner as I have implemented infinite scrolling (it just indicates that you have reached the bottom of whats loaded, without this you wouldnt notice that new cards are being inserted, it rather looks like all cards were loaded off the bat)
function insertThread(threadId, isPost, callback) {
    getThreadData(threadId)
    .then(threadDets => {
        let threadTitle = threadDets.title
        let threadContent = threadDets.content
        const created = fixDaDamnTime(threadDets.createdAt)
        const is_public = threadDets.isPublic
        let likes = threadDets.likes.length
        let creator = threadDets.creatorId

        console.log(threadDets)

        if (threadContent.length > 45) {
            threadContent = threadContent.slice(0, 45) + '...'
        }

        if (threadTitle.length > 35) {
            threadTitle = threadTitle.slice(0, 35) + '...'
        }

        getUserData(creator).then(userJson => {

            let cardHTMLDict = {"threadId": threadId, "threadTitle":threadTitle, "threadContent": threadContent, "userJson": userJson, "created":created}

            let div = makeCardBody(cardHTMLDict, userJson.id, likes)

            if (initialLoad || isPost) {   
                document.getElementById('inner-main-cards').prepend(div)
            }
            else {
                setTimeout(() => {document.getElementById('inner-main-cards').append(div)}, 400)
            }
            
            if (typeof callback === "function") {
                callback(div)
            }
        })
    })
    .catch(error => {
        console.error('Error:', error)
    })
}


// Get Thread ID's
// Simple API call for the 5 thread Ids starting from 'start' index
function getThreadIds (start) {
 
    const idarr = apiFetch(`http://localhost:5005/threads?start=${start}`, 'GET', null, userTok)
    .then(data => {
        if (data.error) {
            return
        }
        return data
    })
    .catch(() => console.error(''))
    return idarr
}


// Get Thread Id's
// Provided a thread Id do an API call to get thread data
function getThreadData(threadId) {
    const intThrdId = Number(threadId)
 
    const data = apiFetch(`http://localhost:5005/thread?id=${intThrdId}`, 'GET', null, userTok)
    .then(data => {
        if (data.error) {
            return
        }
        return data
    })
    .catch(() => console.error(''))
    return data
}

// Post Thread
// Makes POST JSON for posting thread API
// Resets the values of the postthread html for next use
function postThread() {
    const threadTitle = document.getElementById('new-thread-title').value
    const isPublic = document.getElementById('isPublic').checked
    const threadContent = document.getElementById('new-thread-content').value

    let threadJson = {"title": threadTitle, "isPublic": isPublic, "content": threadContent}

    apiFetch('http://localhost:5005/thread', 'POST', threadJson,  userTok)
    .then(data => {
        if (data.error) {
            throw new Error('Error from server: ' + data.error)
        }

        console.log('Thread ID:', data.id)
        insertThread(data.id, true, function(div){
            displayThread(div)
            document.getElementById('new-thread-content').value = ''
            document.getElementById('isPublic').checked = false
            document.getElementById('new-thread-title').value = ''
        })
    })
        
    .catch(error => {
        console.error('Failed to post thread:', error)
    })

}

// Load More Threads
// Ckeeky little function I make that atomatically loads 5 more posts
// Note I left the prmsArr as an array as I wanted to be able to load 10 or 15 threads if I chose, its just more felxible
function loadMore(loaded) {
    let prmsArr = [getThreadIds(loaded)]

    Promise.all(prmsArr).then(threadIdsArr => {

        let threadIds = threadIdsArr.flat(1) 

        let prmsArr = []
        
        for(let i=0; i<threadIds.length; i++){
            prmsArr.push(getThreadData(threadIds[i]))
        }

        return Promise.all(prmsArr)

    })
    .then(threadData => {
        threadData.sort((a,b) => b.createdAt.localeCompare(a.createdAt)) 
        for(let i=0; i < threadData.length; i++){
            insertThread(threadData[i].id, false)
        }
        loading = false
        
    })
    .catch(() => console.error(''))
}


// Switch Content Body
// This function changes the content-body of inner-main, eg if i choose to make a new thread, this opens the post thread html and hides the other, if i choose to display the current thread the current thread is shown and the others are hidden etc
function switchContent(contentBlockId){
    document.getElementById(contentBlockId).style.display = 'block'

    if(currentContentBlock !== undefined && currentContentBlock !== contentBlockId){
        document.getElementById(currentContentBlock).style.display = 'none'
    }

    currentContentBlock = contentBlockId

    if (contentBlockId === 'content-body'){
        document.getElementById('like').style.display = 'block'
        document.getElementById('watch').style.display = 'block'
    }

    else {
        document.getElementById('edit').style.display = 'none'
        document.getElementById('delete').style.display = 'none'
        document.getElementById('like').style.display = 'none'
        document.getElementById('watch').style.display = 'none'
    }


}



//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//---------------------------------------- End Making Thread Stuff -------------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------

//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//---------------------------------------- Start Thread Interaction Stuff --------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------



// Open Edit Thread
// Gets the current threads data and places this in the text area, title box etc
// Displays edit-thread div
function editThread() {
    getThreadData(currentThread)
    .then(threadDetails => {
        const threadTitle = threadDetails.title
        const threadContent = threadDetails.content
        const threadLikes = threadDetails.likes.length
        const created = fixDaDamnTime(threadDetails.createdAt)
        const threadId = threadDetails.id
        const isPublic = threadDetails.isPublic
        const creator = threadDetails.creatorId
        const locked = threadDetails.lock

        console.log(threadDetails)

        let lockedText = undefined

        if (locked) {
            lockedText = 'Locked: True'
        } 
        else {
            lockedText = 'Locked: False'
        }

        document.getElementById('edit-thread-title').value = threadTitle
        document.getElementById('isPublic2').checked = isPublic
        document.getElementById('edit-thread-content').value = threadContent
        document.getElementById('edit-thread-locked').innerText = lockedText

        switchContent('edit-thread')
    })
    .catch(error => console.error('Error:', error))
}



// Submit edit thread div 
// Gets the data of the current thread, this is only required for the ID and locked status
// Gets the current values of the edit thread div
// Place all this in the respective JSON and send to backend
// Reset the edit thread values
// Update threads card
// Display the new thread
function sbmtEditThread() {
    getThreadData(currentThread)
    .then(threadDetails => {
        if (!threadDetails) return 

        const threadId = threadDetails.id
        const threadTitle = document.getElementById('edit-thread-title').value
        const isPublic = document.getElementById('isPublic2').checked
        const threadContent = document.getElementById('edit-thread-content').value
        const threadLocked = threadDetails.locked

        let threadJson = {"id": threadId, "title": threadTitle, "isPublic": isPublic, "lock": threadLocked, "content": threadContent}

        apiFetch('http://localhost:5005/thread', 'PUT', threadJson, userTok)
        .then(data => {
            if (data.error) {
                console.error('Error updating the thread:', data.error)
                return
            }

            updateThread(threadJson, threadId)
            displayThread(document.getElementById(`${threadId}`))
            document.getElementById('edit-thread-content').value = ''
            document.getElementById('isPublic2').checked = false
            document.getElementById('edit-thread-title').value = ''
        })
        .catch(error => console.error('Failed to update thread:', error))
    })
    .catch(error => console.error('Error fetching thread data:', error))
}



// Update a threads card content after an edit
function updateThread(threadData, threadId){
    let title = threadData.title
    let isPublictmp = threadData.isPublic
    let content = threadData.content

    if(content.length > 30){
        content = content.slice(0,30) + '...'
    }

    updateCardHTML(threadId, title, content)
}

// Remove HTML of a card
function removeHTML(threadId){
    const goodbye = document.getElementById(threadId)
    goodbye.innerText = ``
    goodbye.remove()
    currentThread = null
}

// Delete a thread
// Remove the card
// Display top card in inner-main-cards
// Delete from backend
function deleteThread(threadId) {
    const threadJson = {"id": threadId}
    removeHTML(threadId)
    const newDisplayId = document.getElementById('inner-main-cards').querySelector('div').id
    displayThread(document.getElementById(newDisplayId))

    apiFetch('http://localhost:5005/thread', 'DELETE', threadJson, userTok)
    .then(data => {
        if (data.error) {
            console.error('Error:', data.error)
            return
        }
    })
    .catch(error => console.error('Error:', error))
}


// Like or Unlike Thread
// hasLiked is a global variable that gets changed to its opposite upon clicking like/unlike
// Make the respective JSON with this info and the global variable currentThread
function likeChange() {
    hasLiked = !hasLiked
    console.log(hasLiked)

    const likeJson = {'id': currentThread, 'turnon': hasLiked}

    apiFetch('http://localhost:5005/thread/like', 'PUT', likeJson, userTok)
    .then(data => {
        if (data.error) {
            console.error('Error:', data.error)
            return
        }

        let newLikes = document.getElementById('likes-count')
        let likedCard = document.getElementById(`${currentThread}`).querySelector('#likes-count-card')

        console.log(newLikes)

        if (hasLiked) {
            newLikes.innerText = (parseInt(newLikes.innerText) || 0) + 1
            likeBtn.innerText = 'Unlike'
            likedCard.innerText = newLikes.innerText
        }

        else {
            newLikes.innerText = (parseInt(newLikes.innerText) || 0) - 1
            likeBtn.innerText = 'Like'
            likedCard.innerText = newLikes.innerText
        }
    })
    .catch(error => console.error('Error:', error))
}

// Watch or Ignore Thread
// Works exactly the same as likes, just watchees instead
function watchChange() {
    isWatching = !isWatching
    console.log(isWatching)

    const watchJson = {'id': currentThread, 'turnon': isWatching}

    apiFetch('http://localhost:5005/thread/watch', 'PUT', watchJson, userTok)
    .then(data => {
        if (data.error) {
            console.error('Error:', data.error)
            return
        }

        let newWatches = document.getElementById('watch-count')

        if (isWatching) {
            newWatches.innerText = (parseInt(newWatches.innerText) || 0) + 1
            watchBtn.innerText = 'Ignore'
        } else {
            newWatches.innerText = (parseInt(newWatches.innerText) || 0) - 1
            watchBtn.innerText = 'Watch'
        }
    })
    .catch(error => console.error('Error:', error))
}

// Update thread likes and watches live
// This is for section 2.6.2
function likeChecker() {
    if (currentThread !== null && currentThread !== undefined){
        getThreadData(currentThread)
        .then(threadData => {
            document.getElementById('likes-count').innerText = threadData.likes.length
            document.getElementById('watch-count').innerText = threadData.watchees.length
        })
        .catch(() => console.error('Error updating likes and watches'))
    }
    
}


//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//---------------------------------------- End Thread Interaction Stuff --------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------



//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//---------------------------------------- Start Comment Stuff --------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------

// Insert a comment
// Get user data and make comment HTML block
function insertComment(commentJson, commentId) {
    getUserData(commentJson.creatorId)
    .then(userJson => {
        makeCommentHTML(commentJson, userJson, userID)
    })
    .catch(error => console.error('Error inserting comment:', error))
}



// Post a comment
// make the JSON, send to API, reset comment-box, redisplay the current thread
function postComment(parentId) {
    let comment = undefined
    if (parentId === null){
        comment = document.getElementById('comment-box').value
    }
    else {
        comment = (document.getElementById(`${parentId}`)).querySelector('.reply-box').value
    }
    let commentJson = {"id": userID, "content": comment, "threadId": currentThread, "parentCommentId": parentId}

    apiFetch('http://localhost:5005/comment', 'POST', commentJson, userTok)
    .then(data => {
        if (data.error) {
            throw new Error('Error from server: ' + data.error)
        }

        document.getElementById('comment-box').value = ''
        displayThread(document.getElementById(`${currentThread}`))
        
    })
    .catch(error => {
        console.error('Failed to post comment:', error)
    })
}



// Get Thread Comments
// Simple API call for a threads comments, return this promise
function getThreadComments(threadId) {
    const intThrdId = Number(threadId)

    const data = apiFetch(`http://localhost:5005/comments?threadId=${intThrdId}`, 'GET', null, userTok)
    .then(data => {
        if (data.error) {
            return
        }
        console.log(data)
        return data
    })
    .catch(() => console.error(''))
    return data
}


// Get a particular comment of the current thread
// run getthreadcomments and iterate through all the comments, if the commentId is found return this
function getComment(commentId) {
    const commentData = getThreadComments(currentThread).then(commentDict =>{
        for (let i = 0; i < commentDict.length; i++) {
            console.log(commentDict[i].id)
            if (commentDict[i].id === commentId) {
                return commentDict[i]
            }
        }
        console.log('Could not find comment')
        return
    })
    .catch(error => {
        console.error(`Failed to find comment ${commentId}`)
    })
    return commentData
}

// Reply to a comment
// Simply shows the reply box of a comment
// Adds a listener to the sbmtbutton if the current openReply box is not the same as the newreply box
// This means only one listen will be made
// Post this reply as a comment
// Due to the stucture of how i have made comments, these will be nested within a parent div, however each div has a default margin left of 2 or something, so all these margin lefts add up to make a nesting effect, pretty neat
function replyComment (commentHtml){
    let replyBox = commentHtml.querySelector('.reply-div')
    let commentBox = replyBox.querySelector('.reply-box')
    let sbmtBtn = replyBox.querySelector('button')

    if (openReplyBox !== undefined && replyBox !== openReplyBox){
        openReplyBox.style.display = 'none'
    }
    
    if (openEditBox !== undefined) {
        openEditBox.style.display = 'none'
    }

    let commentId = commentHtml.id

    if (replyBox.style.display === 'none') {
        replyBox.style.display = 'block'
    }

    else {
        replyBox.style.display = 'none'
    }

    if (replyBox !== openReplyBox){
        sbmtBtn.addEventListener('click', function() {
            console.log('trying to reply')
            postComment(commentId)
        })
    }
    
    openReplyBox = replyBox

}


// Update comment
// Works similar to post comment but uses PUT call and retreives
// The edit comment div bock has the content already in its text area so this does not need to be filled in
function updateComment (commentId, commentContent){
    let commentEditJson = {"id": commentId, "content": commentContent}

    console.log(commentContent)

    apiFetch('http://localhost:5005/comment', 'PUT', commentEditJson, userTok)
    .then(data => {
        if (data.error) {
            throw new Error('Error from server: ' + data.error)
        }

        document.getElementById('comment-box').value = ''
        displayThread(document.getElementById(`${currentThread}`))
        
    })
    .catch(error => {
        console.error('Failed to post comment:', error)
    })
}

// Works the same way as reply comment but values are already there, and uses update comment inseatd of post comment
function editComment (commentHtml){
    let commentorId = parseInt(commentHtml.querySelector('.commentor-id').id)
    console.log(commentorId)
    console.log(userID)

    if (!isAdmin && commentorId !== userID){
        alert('You are not an allowed to edit this comment')
        return
    }

    let editBox = commentHtml.querySelector('.comm-edit-div')
    let editText = editBox.querySelector('.comm-edit-box')
    let sbmtBtn = editBox.querySelector('button')
    let commentId = commentHtml.id


    if (openEditBox !== undefined && editBox !== openEditBox){
        openEditBox.style.display = 'none'
    }
    
    if (openReplyBox !== undefined) {
        openReplyBox.style.display = 'none'
    }

    if (editBox.style.display === 'none') {
        editBox.style.display = 'block'
    }

    else {
        editBox.style.display = 'none'
    }
    
    if (editBox !== openEditBox) {
        sbmtBtn.addEventListener('click', function() {
            console.log('trying to edit')
            updateComment(commentId, editText.value)
        })
    }
    openEditBox = editBox
    
}


// Like comment HTML update
// Simply just updates the display of likes (the call is in the next function)
function updateComLikes(commentHtml, turnedOn){
    let text = 'Like'
    let count = commentHtml.querySelector('.likes-count-comm')
    if (turnedOn) {
        text = 'Unlike'
        count.innerText = (parseInt(count.innerText) || 0) + 1
    }
    else {
        count.innerText = (parseInt(count.innerText) || 0) - 1
    }

    commentHtml.querySelector('.like-comment').innerText = text


}

// Like a comment
// Provided the commentHTML block, get the comment data then make the JSON and send to respective API
// Call updateComLikes 
function likeComment(commentHtml){

    let commentId = parseInt(commentHtml.id)

    getComment(commentId)
    .then(commentDict => {

        let turnedOn = false
        if (commentDict.likes.includes(userID)) {
            turnedOn = true
        }

        let comLikeJson = {"id": commentDict.id, "turnon": !turnedOn}
        console.log(comLikeJson)
        updateComLikes(commentHtml, !turnedOn)

        return comLikeJson

    }).then (comLikeJson => {

    apiFetch('http://localhost:5005/comment/like', 'PUT', comLikeJson, userTok)
    .then(data=> {
        if (data.error) {
            throw new Error('Error from server: ' + data.error)
        }

        return data
    })
    .catch(() => console.error('There was an error liking comment'))
    })
}

// Was not in the spec, might make this later
function deleteComment(commentHtml){

}




//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//------------------------------------------------------------------------------------------------
//---------------------------------------- End Comment Stuff --------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------



//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//---------------------------------------- Start User Stuff --------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------

// Get a User's Data
// API call for user data
function getUserData(userId) {

    const userData = apiFetch(`http://localhost:5005/user?userId=${userId}`, 'GET', null, userTok)
    .then(data => {
        if (data.error) {
            return
        }

        return data
    })
    .catch(() => console.error(''))
    return userData
}

// Update a users role
// Provided the id of the current viewing profile, make the API call
function updateRole(id) {
    let newRole = document.getElementById('role-select').value
    let turnOn = true
    console.log(newRole)

    if (newRole === 'user') turnOn = false

    let roleChangeJson = {"userId": id, "turnon": turnOn}

    console.log(roleChangeJson)

    apiFetch('http://localhost:5005/user/admin', 'PUT', roleChangeJson, userTok)
    .then(data => {
        if (data.error) {
            console.error("Error changing user role")
            return
        }
    })
    .catch(error => console.error('Failed to change user role:', error))
}

// Show a users profile
// When a user is selected, change the main body and got to profile body
// Get the user's data 
// The using this make the profile HTML depending on whether the current user is this user or not
// Also provide populateprofile with admin status
function showUser(userId) {
    changeMain()
    
    if (currentMain === 'profile-body'){
        getUserData(userId)
        .then(userData => {
            return userData
        })
        .then(userData => {
            if (userData.id === userID)
            populateProfile(true, isAdmin, userData)

            else 
            populateProfile(false, isAdmin, userData)

            currentProfile = userData
            return userThreads(userData.id)
        })
        .catch(() => console.error('Error showing user'))
    }
 
}

// Update a users details
// Get the values of the form in
// Use the fileToDataUrl function (i editted it a tiny bit) to make an imgURL
// Once done do an API call for changing a users details is called but
// Incase of an image change we need to reload all the thread cards again, so then getThreadIds on the first 15 thread ID's
// Then when resolved, get each ids data
// Then when resolved sort them and call insert thread on each one
// Image updated on cards, voila
function updateUser() {
    const newEmail = document.getElementById('edit-email').value
    const newName = document.getElementById('edit-name').value
    const newPass = document.getElementById('edit-password').value
    const newImg = document.getElementById('edit-image').files[0]

    fileToDataUrl(newImg).then(imgURL => {
        console.log(imgURL)

        let  userChangeJson = undefined
        if (imgURL === null) {
            userChangeJson = {'email':newEmail, 'password': newPass, 'name': newName}
        }

        else {
            userChangeJson = {'email': newEmail, 'password': newPass, 'name': newName, 'image': imgURL}
            document.getElementById('svg-img').style.display = 'none'
            const img = new Image()
            img.src = imgURL
            if (userBtn.childElementCount > 1)  {
                userBtn.removeChild(userBtn.querySelector('img'))
            }
            document.getElementById('userBtn').appendChild(img)
        }
        console.log(userChangeJson)

        return apiFetch(`http://localhost:5005/user`, 'PUT', userChangeJson, userTok)
        .then(data => {
            if (data.error) {
                throw new Error('Error from server: ' + data.error)
            }
            showUser(userID)
            let cardsColumn = document.getElementById('inner-main-cards')
    
            while (cardsColumn.firstChild) {
    
                cardsColumn.removeChild(cardsColumn.firstChild)
            }
            let prmsArr = [getThreadIds(0), getThreadIds(5), getThreadIds(10)]
            initialLoad = true
    
            return Promise.all(prmsArr)
        })
        .then(threadIdsArr => {
            let threadIds = threadIdsArr.flat(1) 
            let prmsArr = []
            for(let i=0; i<threadIds.length; i++){
                prmsArr.push(getThreadData(threadIds[i]))
            }

            return Promise.all(prmsArr)
        })
        .then(threadData => {
    
            threadData.sort((a,b) => b.createdAt.localeCompare(a.createdAt)) 
    
            for(let i=0; i < threadData.length; i++){
                insertThread(threadData[i].id, false)
            }
            
            initialLoad = false
            
        })
        .catch(()=> console.error('There was an error changing user details'))

    }) 
}



// IM SUCH A WEAPON, PUTTIN FRICKEN RECURSIVE PROMISES AND DAT IN THIS MF, FWEIONUIFEWIBUFEWFWQ EWHJBFEWYUBG2Q  
// User Threads
// Get all thread Ids
// Make array of getThreadData promises (array that contains every single thread data promise available)
// Resolve this array of promies
// Iterate through each one and if it was created by the provided userId, append a getThreadComments promise that resolves to provide the users thread data and comments in a dictionary (the reason for this is such that we can get the number of comments on the users thread)
// Now resolve all these
// Then we have a list of dictionaries containing every thread and every comment of that thread that was made by the given userId, (wrap ur head round that, took me a while)
// Now we can call the function to make the userthreads for each one of these list items
// User threads obtained
function userThreads(userId){
    return getAllThreads(0, [])
    .then(allUserThreads => {

        let threadDataPrms = []

        for (let i = 0; i < allUserThreads.length; i++){
            threadDataPrms.push(getThreadData(allUserThreads[i]))
        }

        return Promise.all(threadDataPrms)
    })
    .then(allThreadData => {
        console.log(allThreadData)

        let threadWithComm = []

        for(let i = 0; i < allThreadData.length; i++){
            if (allThreadData[i].creatorId === userId) {
                threadWithComm.push(getThreadComments(allThreadData[i].id).then(comments => {
                    return {'threadData': allThreadData[i], 'commentData': comments}
                }))
            }
        }

        return Promise.all(threadWithComm)
    })
    .then(threadWithComm => {
        console.log(threadWithComm)
        

        for (let i = 0; i < threadWithComm.length; i++) {

            makeUserThreads(threadWithComm[i].threadData, threadWithComm[i].commentData)
        }
    })
    .catch(() => console.error('Error making user threads'))
}

// let allUserThreads = []

// Get Every Thread Ever Made
// Had to make this cause there is not reference or API call that will give me how many threads there actually are
// This essentially builds its own promise i.e.
// getThreadIds(load).then(data=>{getThreadIds(loaded + 5).then(data=>{getThreadIds(loaded+10).then(............ return threadIds)})})
// Except since we are calling with getAllThreads we are essentially keeping track of the threadIds array, contatinating the returned Ids at each then step
// Eventually we get to the point where getThreadIds doesnt resturn anything anymore and so we return the build up of the threadId array, since getAllThreads returns that whole chain of thens the final threadId return is what this whole thing will resolve to
// Very proud of this function pls give bonus marks for brain power
function getAllThreads(load, threaIds) {
    return getThreadIds(load).then(data => {

        if (data.length === 0){
            console.log('MADE IT TO BOTTOM OF RECURSION')
            return threaIds
        }
  
        else {
            let newIdArray = threaIds.concat(data)
            return getAllThreads(load + 5, newIdArray)
        }
    })  
    .catch(() => console.error('Error obtaining all threads'))

    

}




//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//---------------------------------------- End User Stuff --------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------







//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//---------------------------- Start Displaying Thread (Big Boy Stuff) -------------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------

// Display the thread data of the selected card
// Get thread data from the cards Id (i used value for some reason, just go with it)
// Then only using the creatorId, get the threads creator details
// Then from this data, make a dictionary that gets given to makeQsHTML this makes the question section of the HTML and fetch the threads comments
// When resolved we have the comments and thus we can make the comments HTML using makeAsHTML (this just makes the Answers title and gives the number of comments)
// To make the comments however we need to iterate through the resolved and sorted threadComments and call insert comment
// This ultimately calls makeCommentHTML for each threadComment element
// Insert and display  other buttons and meta data, likes watch, like, (if admin or user) edit and delete
// Change the inner text of these buttons to their respective correct values
// Also highlight which card have been selected
// Save some variables that are to be used i other functions and swicth the content
// This displayThreads is really the engine of alot of functions in this file, alot of variables are set from here alot of referencing comes from here
// In hindsight I shouldnt have made this like this but bit late now
function displayThread(card) {
    if (!card) {
        console.log('Card could not be found, display thread failed')
        return
    } 


    getThreadData(card.getAttribute('value'))
    .then(threadDetails => {
        if (!threadDetails) return 

        const threadTitle = threadDetails.title
        const threadContent = threadDetails.content
        const threadLikes = threadDetails.likes.length
        const threadWatches = threadDetails.watchees.length
        const created = fixDaDamnTime(threadDetails.createdAt)
        const threadId = threadDetails.id
        const isPublic = threadDetails.isPublic
        const creatorId = threadDetails.creatorId
        hasLiked = threadDetails.likes.includes(userID)
        isWatching = threadDetails.watchees.includes(userID)

        getUserData(creatorId)
        .then(userJson => {
            if (!userJson) return 

            const QsHTMLDict = {"threadId": threadId, "threadTitle": threadTitle, "userJson": userJson,"threadContent": threadContent
            }

            makeQsHTML(QsHTMLDict)

            getThreadComments(threadId)
            .then(threadComments => {
                const numComments = threadComments.length
                
                makeAsHTML(numComments)

                threadComments.sort((a, b) => a.createdAt.localeCompare(b.createdAt))

                threadComments.forEach(comment => {
                    insertComment(comment, comment.id)
                })

                document.getElementById('date-created').innerText = `Date: ${created.date} | Time: ${created.time}`
                document.getElementById('likes-count').innerText = `${threadLikes}`
                document.getElementById('watch-count').innerText = `${threadWatches}`
                document.getElementById('meta-info').style.display = 'block'
                document.getElementById('like-watch-box').style.display = 'block'
                document.getElementById('content-body').style.display = 'block'

                if (hasLiked) {
                    likeBtn.innerText = 'Unlike'
                } 
                else {
                    likeBtn.innerText = 'Like'
                }     
                
                
                if (isWatching) {
                    watchBtn.innerText = 'Ignore'
                } 
                else {
                    watchBtn.innerText = 'Watch'
                }

                commentBtn = document.getElementById('post-comment')

                if (currentThread !== null) {
                    document.getElementById(currentThread).classList.add('card')
                    document.getElementById(currentThread).classList.remove('card-selected')
                }
                card.classList.remove('card')
                card.classList.add('card-selected')

                if (hasLiked) {
                    likeBtn.innerText = 'Unlike'
                }

                else {
                    likeBtn.innerText = 'Like'
                }
                
                if (isWatching) {
                    watchBtn.innerText = 'Ignore'
                }

                else {
                    watchBtn.innerText = 'Watch'
                }

                switchContent('content-body')
                currentThread = threadId
                console.log(document.getElementById(currentThread))
                document.getElementById('comment-section').style.display = null

                if (userID === creatorId || isAdmin === true) {
                    document.getElementById('edit').style.display = 'block'
                    document.getElementById('delete').style.display = 'block'
                    canDelete = true
                    canEdit = true
                } 
                else {
                    document.getElementById('edit').style.display = 'none'
                    document.getElementById('delete').style.display = 'none'
                    canDelete = false
                    canEdit = false
                }
            })
            .catch(error => console.error('Error loading thread comments:', error))
        })
        .catch(error => console.error('Error loading user data:', error))
    })
    .catch(error => console.error('Error loading thread data:', error))
}



//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//---------------------------------------- End Displaying Thread (Big Boy Stuff) ----------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------






//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//----------- Start Things I made and rely on stuff stored in main so cbf moving into helper.js ----------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------

// Change the current main to the forumn page, profile page, profile update page
function changeMain() {
    if (currentMain !== 'profile-body'){
        document.getElementById('forumn-body').style.display = 'none'
        document.getElementById('profile-body').style.display = null
        document.getElementById('new-threadBtn').style.display = 'none'
        document.getElementById('exit-profile').style.display = 'block'
        document.getElementById('like').style.display = 'none'
        document.getElementById('watch').style.display = 'none'
        document.getElementById('delete').style.display = 'none'
        document.getElementById('edit').style.display = 'none'
        document.getElementById('profile-update-body').style.display = 'none'
        document.getElementById('edit-image').value = null
        document.getElementById('edit-name').value = ''
        document.getElementById('edit-email').value = ''
        document.getElementById('edit-password').value = ''

        currentMain = 'profile-body'
    }
    else {
        document.getElementById('profile-body').style.display = 'none'
        document.getElementById('forumn-body').style.display = null
        document.getElementById('new-threadBtn').style.display = 'block'
        document.getElementById('exit-profile').style.display = 'none'

        if (currentThread !== undefined && currentThread !== null)
        displayThread(document.getElementById(`${currentThread}`))

        currentProfile = undefined
        currentMain = 'forumn-body'
    }
}

// Chage to update user page idk why i made this but cbf changing now
function updateUserPage() {
    document.getElementById('profile-update-body').style.display = 'block'
    document.getElementById('profile-body').style.display = 'none'
    currentMain = 'profile-update-body'
}


// Used for login and register
function nextPage(page) {
    document.getElementById(currentPage).style.display = 'none'
    document.getElementById(page).style.display = "block"
    pageHistory.push(currentPage)
    currentPage = page
    console.log(currentPage)
    if (currentPage === 'login-page') document.getElementById('back').style.display = 'none'
    else {document.getElementById('back').style.display = 'block'}
}

// Used for login and register
function backPage () {
    if (pageHistory.length >= 1){
        previousPage = pageHistory[pageHistory.length - 1]
        document.getElementById(currentPage).style.display = 'none'
        document.getElementById(previousPage).style.display = 'block' 
        pageHistory.pop()
        if (currentPage = 'error-page'){
            document.getElementById('error-message').innerText = ''
        }
        currentPage = previousPage
    }
    if (currentPage === 'login-page') document.getElementById('back').style.display = 'none'
    else {document.getElementById('back').style.display = 'block'}
}

// Reset all variables and pages and go back to login page
function logOut() {
    nextPage('login-page')
    userTok = ''
    userID = ''
    pageHistory = []
    back.style.display = 'block'
    logOutBtn.style.display = 'none'
    currentContentBlock = undefined
    currentThread = null
    currentMain = null
    initialLoad = true
    hasLiked = false
    isWatching = false
    userTok = ''
    userID = null
    loaded = 15
    loading = false
    currentProfile = undefined


    document.getElementById('inner-main-cards').innerText = ''
    document.getElementById('content-body').style.display = 'none'
    document.getElementById('forumn-body').style.display = null
    document.getElementById('profile-body').style.display = 'none'
    document.getElementById('profile-update-body').style.display = 'none'
    document.getElementById('like').style.display = 'none'
    document.getElementById('edit').style.display = 'none'
    document.getElementById('delete').style.display = 'none'
    document.getElementById('watch').style.display = 'none'
    document.getElementById('exit-profile').style.display = 'none'

    if (userBtn.querySelector('img')){
        userBtn.removeChild(userBtn.querySelector('img'))
    }
    else 
    userBtn.querySelector('svg').style.display = 'block'

    


}

//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//--------------------------------------------------------------------------------------------------
//----------- End Things I made and rely on stuff stored in main so cbf moving into helper.js ----------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------
//---------------------------------------------------------------------------------------------------



function main(){
    back.addEventListener('click', ()=> {backPage()})
    regSubmit.addEventListener('click', () => {registerUser()})
    register.addEventListener('click', () => {nextPage('register-page')})
    logSubmit.addEventListener('click', ()=> {loginUser()})
    errorClose.addEventListener('click', ()=> {backPage()})
    errorCloseIcon.addEventListener('click', ()=> {backPage()})
    logOutBtn.addEventListener('click', ()=>{logOut()})
    newThreadBtn.addEventListener('click', () =>{switchContent('new-thread')})
    post.addEventListener('click', () => {postThread()})
    cardsPrnt.addEventListener('click', function(e){displayThread(e.target.closest('.card'))})
    edit.addEventListener('click', ()=>{editThread()})
    editSbmt.addEventListener('click', ()=>{sbmtEditThread()})
    deleteBtn.addEventListener('click', ()=>{deleteThread(currentThread)})
    likeBtn.addEventListener('click', ()=> likeChange())
    commentBtn.addEventListener('click', ()=>postComment(null))
    watch.addEventListener('click', ()=>watchChange())
    userBtn.addEventListener('click', ()=> showUser(userID))
    exitProfileBtn.addEventListener('click', ()=> changeMain())

    AsInteract.addEventListener('click', function(e){

        if (e.target === e.target.closest('.reply')) replyComment(e.target.closest('.comment'))

        else if (e.target === e.target.closest('.like-comment')) likeComment(e.target.closest('.comment'))

        else if (e.target === e.target.closest('.edit-comment')) editComment(e.target.closest('.comment'))

    })

    document.addEventListener('click', function(e){
        if (
            e.target === e.target.closest('.card-creatorId') ||
            e.target === e.target.closest('.creator-id') ||
            e.target === e.target.closest('.commentor-id')
        ) showUser(e.target.id)

    })

    document.addEventListener('click', function(e){
        if (e.target === e.target.closest('#update-profile'))
        updateUserPage()
    })

    saveProf.addEventListener('click', () => {updateUser()})


    document.addEventListener('click', function(e) {
        if (e.target === e.target.closest('#update-role') && isAdmin === true) updateRole(currentProfile.id)
    })

    document.getElementById('inner-main-cards').addEventListener('scroll', ()=>{
        let cardBarHeight = document.getElementById('inner-main-cards').scrollHeight
        let currentScroll = document.getElementById('inner-main-cards').scrollTop + window.innerHeight
        if(currentScroll > cardBarHeight && loading === false){
            loading = true
            loadMore(loaded)
            loaded=loaded+5
        }
    })

    setInterval(()=> likeChecker(), 1000)

}

main()




// DOM Elements
const matchesContainer = document.getElementById('matchesContainer');
const navLinks = document.querySelectorAll('nav ul li a');
const playerSection = document.getElementById('playerSection');
const backButton = document.getElementById('backButton');

// Player instance
let player = null;
let allMatches = []; // Store all matches for filtering

// Fetch matches from the JSON endpoint
async function fetchMatches() {
    try {
        const response = await fetch('https://raw.githubusercontent.com/drmlive/fancode-live-events/refs/heads/main/fancode.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        // The actual matches are in the 'matches' property of the JSON
        allMatches = data.matches || [];
        displayMatches(allMatches);
        return allMatches;
    } catch (error) {
        console.error('Error fetching matches:', error);
        matchesContainer.innerHTML = `<div class="loading">Failed to load matches. Please try again later.</div>`;
    }
}

// Display matches in the grid
function displayMatches(matches) {
    if (!matches || matches.length === 0) {
        matchesContainer.innerHTML = `<div class="loading">No matches available at the moment.</div>`;
        return;
    }

    matchesContainer.innerHTML = matches.map(match => `
        <div class="match-card" data-status="${match.status}" data-id="${match.match_id}">
            <img src="${match.src}" alt="${match.title}" class="match-image" onerror="this.src='https://via.placeholder.com/300x180/111/00a6ff?text=Match+Image'">
            <div class="match-info">
                <span class="match-category">${match.event_category}</span>
                <h3 class="match-title">${match.title}</h3>
                <div class="match-event">${match.event_name}</div>
                <div class="match-status status-${match.status.toLowerCase()}">${match.status}</div>
                <div class="match-time">${match.startTime || 'Time to be announced'}</div>
                <button class="watch-btn">Watch</button>
            </div>
        </div>
    `).join('');

    // Add click event listeners to match cards and watch buttons
    document.querySelectorAll('.match-card').forEach(card => {
        card.addEventListener('click', (e) => {
            // Only trigger if not clicking on the watch button
            if (e.target.classList.contains('watch-btn')) return;
            const matchId = card.dataset.id;
            playMatch(matchId, matches);
        });
    });
    
    document.querySelectorAll('.watch-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = button.closest('.match-card');
            const matchId = card.dataset.id;
            playMatch(matchId, matches);
        });
    });
}

// Play selected match
function playMatch(matchId, matches) {
    const match = matches.find(m => m.match_id == matchId);
    if (!match || !match.adfree_url) {
        alert('Stream not available for this match');
        return;
    }

    // Replace the domain in the adfree URL
    const modifiedUrl = match.adfree_url.replace('https://in-mc-fdlive.fancode.com', 'https://bd-mc-fdlive.fancode.com');

    // Show player section
    playerSection.style.display = 'block';
    backButton.style.display = 'block';
    
    // Setup JW Player
    if (player) {
        player.remove(); // Remove existing player instance
    }
    
    player = jwplayer("player").setup({
        controls: true,
        displaytitle: true,
        displaydescription: true,
        abouttext: "Fancode BD",
        aboutlink: "",
        skin: { name: "netflix" },
        playlist: [{
            title: match.title,
            description: match.event_name,
            image: match.src,
            sources: [{
                file: modifiedUrl,
                type: "hls",
                label: "Auto",
                default: true
            }]
        }],
        autostart: false
    });

    // Play after 3 seconds
    setTimeout(() => {
        if (player) {
            player.play();
        }
    }, 3000);

    player.on('error', function(event) {
        console.error('Player error:', event);
        alert('Error loading stream. Please try another channel.');
    });

    // Scroll to player section
    playerSection.scrollIntoView({ behavior: 'smooth' });
}

// Filter matches by status
function filterMatches(status) {
    if (status === 'all') {
        displayMatches(allMatches);
    } else {
        const filteredMatches = allMatches.filter(match => match.status === status);
        displayMatches(filteredMatches);
    }
}

// Set active nav link
function setActiveNav(link) {
    navLinks.forEach(navLink => navLink.classList.remove('active'));
    link.classList.add('active');
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    // Fetch matches on page load
    fetchMatches();
    
    // Add event listeners to nav links
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const filter = link.textContent.trim();
            
            if (filter === 'All Matches') {
                filterMatches('all');
            } else if (filter === 'LIVE Now') {
                filterMatches('LIVE');
            } else if (filter === 'UPCOMING') {
                filterMatches('UPCOMING');
            }
            
            setActiveNav(link);
        });
    });
    
    // Back button event listener
    backButton.addEventListener('click', () => {
        playerSection.style.display = 'none';
        backButton.style.display = 'none';
        if (player) {
            player.remove();
            player = null;
        }
        // Scroll to matches section
        matchesContainer.scrollIntoView({ behavior: 'smooth' });
    });
});

// Handle window resize for video player
window.addEventListener('resize', () => {
    if (player && playerSection.style.display !== 'none') {
        // JW Player should handle resizing automatically
    }
});
// محرك المقاعد الصوتية المطور (النسخة الماسية) - ابن هادي بجدارة
window.initVoiceSeats = function() {
    if (!window.roomId) return;
    
    // إنشاء 6 مقاعد صوتية في الـDOM إذا لم تكن موجودة
    const seatsContainer = document.getElementById('voiceSeatsContainer');
    if (seatsContainer && seatsContainer.children.length === 0) {
        seatsContainer.innerHTML = '';
        for (let i = 1; i <= 6; i++) {
            const seatDiv = document.createElement('div');
            seatDiv.className = 'voice-seat';
            seatDiv.setAttribute('onclick', `handleSeatClick(${i})`);
            seatDiv.innerHTML = `<i class="fas fa-microphone-slash" style="opacity:0.2;"></i><span style="position:absolute; font-size:8px; bottom:2px; color:rgba(255,215,0,0.3);">${i}</span>`;
            seatsContainer.appendChild(seatDiv);
        }
    }
    
    db.ref(`rooms/${window.roomId}/voiceSeats`).on('value', snap => {
        const seats = snap.val() || {};
        const seatElements = document.querySelectorAll('.voice-seat');
        const mainBtn = document.getElementById('mainSeatControl');
        let mySeatIndex = null;

        // تحديد عدد المقاعد بـ 6 فقط
        const maxSeats = 6;
        
        seatElements.forEach((seatEl, index) => {
            const seatNum = index + 1;
            if (seatNum > maxSeats) {
                seatEl.style.display = 'none';
                return;
            }
            seatEl.style.display = 'flex';
            
            const data = seats[seatNum];

            if (data && data.uid) {
                seatEl.classList.add('occupied');
                if (window.currentUser && data.uid === window.currentUser.uid) mySeatIndex = seatNum;

                // تحديث حالة الوميض والـكتم بـدقة
                if (data.isSpeaking) seatEl.classList.add('is-speaking');
                else seatEl.classList.remove('is-speaking');

                if (data.muted) seatEl.classList.add('muted-active');
                else seatEl.classList.remove('muted-active');

                seatEl.innerHTML = `
                    <img src="${window.fixAvatar(data.avatar)}" style="width:100%; height:100%; border-radius:12px; border:2px solid ${data.muted ? '#ff4757' : '#2ed573'}; object-fit:cover;">
                    <div class="seat-user-tag">${data.username || "رعية"}</div>
                    <div class="mic-status-icon">
                        <i class="fas ${data.muted ? 'fa-microphone-slash' : 'fa-microphone'}" style="color:${data.muted ? '#ff4757' : '#2ed573'};"></i>
                    </div>
                    <span style="position:absolute; font-size:8px; bottom:2px; color:rgba(255,215,0,0.7);">${seatNum}</span>
                `;
            } else {
                seatEl.classList.remove('occupied', 'is-speaking', 'muted-active');
                seatEl.innerHTML = `<i class="fas fa-microphone-slash" style="opacity:0.2;"></i><span style="position:absolute; font-size:8px; bottom:2px; color:rgba(255,215,0,0.3);">${seatNum}</span>`;
            }
        });

        if (mainBtn) {
            if (mySeatIndex) {
                mainBtn.classList.add('on-seat');
                mainBtn.innerHTML = `<i class="fas fa-sign-out-alt"></i>`;
                window.currentMySeat = mySeatIndex;
            } else {
                mainBtn.classList.remove('on-seat');
                mainBtn.innerHTML = `<i class="fas fa-chair"></i>`;
                window.currentMySeat = null;
            }
        }
    });
};

window.toggleAutoSeat = function() {
    if (!window.currentUser || !window.userData) return;
    if (window.currentMySeat) {
        db.ref(`rooms/${window.roomId}/voiceSeats/${window.currentMySeat}`).remove();
    } else {
        db.ref(`rooms/${window.roomId}/voiceSeats`).once('value').then(snap => {
            const seats = snap.val() || {};
            const maxSeats = 6; // تحديد 6 مقاعد فقط
            let targetIndex = null;
            for (let i = 1; i <= maxSeats; i++) {
                if (!seats[i]) { targetIndex = i; break; }
            }
            if (targetIndex) {
                db.ref(`rooms/${window.roomId}/voiceSeats/${targetIndex}`).set({
                    uid: window.currentUser.uid,
                    username: window.userData.username,
                    avatar: window.userData.avatar || "",
                    muted: false,
                    timestamp: firebase.database.ServerValue.TIMESTAMP
                });
            } else { alert("ديوان الصوت مـكتمل! (6 مقاعد فقط)"); }
        });
    }
};

window.handleSeatClick = function(index) {
    if (!window.currentUser || !window.userData) return;
    if (index > 6) return; // التأكد من أن الفهرس لا يتجاوز 6
    
    const seatRef = db.ref(`rooms/${window.roomId}/voiceSeats/${index}`);
    seatRef.once('value').then(snap => {
        const data = snap.val();
        if (data && data.uid === window.currentUser.uid) {
            seatRef.update({ muted: !data.muted });
        } else if (!data) {
            seatRef.set({
                uid: window.currentUser.uid,
                username: window.userData.username,
                avatar: window.userData.avatar || "",
                muted: false,
                timestamp: firebase.database.ServerValue.TIMESTAMP
            });
        }
    });
};

setTimeout(window.initVoiceSeats, 2000);
const initialBalance = 10000;

const assets = [
    {symbol:"EURUSD", name:"Euro / US Dollar", category:"Forex", price:1.0850, change:0.32},
    {symbol:"GBPUSD", name:"British Pound / US Dollar", category:"Forex", price:1.2650, change:-0.18},
    {symbol:"USDJPY", name:"US Dollar / Japanese Yen", category:"Forex", price:149.50, change:0.21},
    {symbol:"BTCUSD", name:"Bitcoin", category:"Crypto", price:67500, change:1.45},
    {symbol:"ETHUSD", name:"Ethereum", category:"Crypto", price:3500, change:0.85},
    {symbol:"SOLUSD", name:"Solana", category:"Crypto", price:180, change:-0.65},
    {symbol:"AAPL", name:"Apple", category:"Stocks", price:225, change:0.75},
    {symbol:"TSLA", name:"Tesla", category:"Stocks", price:340, change:-1.12},
    {symbol:"NVDA", name:"NVIDIA", category:"Stocks", price:145, change:1.84},
    {symbol:"XAUUSD", name:"Gold", category:"Commodities", price:2650, change:0.45},
    {symbol:"XAGUSD", name:"Silver", category:"Commodities", price:31.20, change:-0.25},
    {symbol:"USOIL", name:"Crude Oil", category:"Commodities", price:68.50, change:0.55}
];

function loadAccount() {
    try {
        const saved = JSON.parse(localStorage.getItem("neuralinkDemo"));

        if (saved && Number.isFinite(saved.balance) &&
            Array.isArray(saved.positions) &&
            Array.isArray(saved.history)) {
            return saved;
        }
    } catch (error) {
        console.warn("Could not load saved demo account.");
    }

    return {
        balance: initialBalance,
        positions: [],
        history: []
    };
}

let account = loadAccount();
let direction = "BUY";

const money = number =>
    "$" + number.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

const numberFormat = number =>
    number.toLocaleString("en-US", {
        maximumFractionDigits: 6
    });

function saveAccount() {
    localStorage.setItem("neuralinkDemo", JSON.stringify(account));
}

function getAsset(symbol) {
    return assets.find(asset => asset.symbol === symbol);
}

function getUnrealizedPL() {
    return account.positions.reduce((total, position) => {
        const asset = getAsset(position.symbol);

        if (!asset) return total;

        const multiplier = position.direction === "BUY" ? 1 : -1;

        return total +
            (asset.price - position.entryPrice) *
            position.quantity * multiplier;
    }, 0);
}

function renderDashboard() {
    const unrealized = getUnrealizedPL();

    document.getElementById("balance").textContent =
        money(account.balance);

    document.getElementById("equity").textContent =
        money(account.balance + unrealized);

    document.getElementById("positionCount").textContent =
        account.positions.length;

    const profit = document.getElementById("profitLoss");

    profit.textContent = money(unrealized);
    profit.style.color = unrealized >= 0 ? "#31d69e" : "#f36c75";
}

function renderMarkets(filter = "") {
    const table = document.getElementById("marketTable");

    const filtered = assets.filter(asset =>
        asset.symbol.toLowerCase().includes(filter.toLowerCase()) ||
        asset.name.toLowerCase().includes(filter.toLowerCase()) ||
        asset.category.toLowerCase().includes(filter.toLowerCase())
    );

    if (!filtered.length) {
        table.innerHTML = '<tr><td colspan="5" class="empty">No markets found.</td></tr>';
        return;
    }

    table.innerHTML = filtered.map(asset => `
        <tr>
            <td class="asset-name">${asset.symbol}</td>
            <td>${asset.category}</td>
            <td>${money(asset.price)}</td>
            <td class="${asset.change >= 0 ? "change-up" : "change-down"}">
                ${asset.change >= 0 ? "+" : ""}${asset.change.toFixed(2)}%
            </td>
            <td>
                <button class="action-btn" data-trade="${asset.symbol}">
                    Trade
                </button>
            </td>
        </tr>
    `).join("");
}

function renderPositions() {
    const table = document.getElementById("positionsTable");

    if (!account.positions.length) {
        table.innerHTML = `
            <tr><td colspan="6" class="empty">
                You have no open positions yet.
            </td></tr>`;
        return;
    }

    table.innerHTML = account.positions.map(position => {
        const asset = getAsset(position.symbol);
        const multiplier = position.direction === "BUY" ? 1 : -1;

        const pnl = asset
            ? (asset.price - position.entryPrice) *
              position.quantity * multiplier
            : 0;

        return `
            <tr>
                <td>${position.symbol}</td>
                <td>${position.direction}</td>
                <td>${numberFormat(position.quantity)}</td>
                <td>${money(position.entryPrice)}</td>
                <td class="${pnl >= 0 ? "change-up" : "change-down"}">
                    ${money(pnl)}
                </td>
                <td>
                    <button class="close-btn"
                        data-close="${position.id}">
                        Close
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

function renderHistory() {
    const table = document.getElementById("historyTable");

    if (!account.history.length) {
        table.innerHTML = `
            <tr><td colspan="6" class="empty">
                No completed trades yet.
            </td></tr>`;
        return;
    }

    table.innerHTML = account.history.slice().reverse().map(trade => `
        <tr>
            <td>${trade.symbol}</td>
            <td>${trade.direction}</td>
            <td>${numberFormat(trade.quantity)}</td>
            <td>${money(trade.entryPrice)}</td>
            <td>${money(trade.exitPrice)}</td>
            <td class="${trade.pnl >= 0 ? "change-up" : "change-down"}">
                ${money(trade.pnl)}
            </td>
        </tr>
    `).join("");
}

function renderAll() {
    renderDashboard();
    renderMarkets(document.getElementById("search").value);
    renderPositions();
    renderHistory();
}

function populateAssets() {
    const select = document.getElementById("assetSelect");

    select.innerHTML = assets.map(asset => `
        <option value="${asset.symbol}">
            ${asset.symbol} - ${asset.name}
        </option>
    `).join("");

    updateTradePreview();
}

function updateTradePreview() {
    const symbol = document.getElementById("assetSelect").value;
    const asset = getAsset(symbol);
    const quantity = Number(document.getElementById("quantity").value);

    if (!asset) return;

    document.getElementById("tradePrice").textContent =
        money(asset.price);

    document.getElementById("estimatedValue").textContent =
        money(asset.price * (Number.isFinite(quantity) ? quantity : 0));
}

function setDirection(value) {
    direction = value;

    document.getElementById("buyBtn")
        .classList.toggle("selected", value === "BUY");

    document.getElementById("sellBtn")
        .classList.toggle("selected", value === "SELL");
}

function showMessage(message, type) {
    const element = document.getElementById("tradeMessage");

    element.textContent = message;
    element.className = "message " + type;
}

function executeTrade() {
    const symbol = document.getElementById("assetSelect").value;
    const asset = getAsset(symbol);
    const quantity = Number(document.getElementById("quantity").value);

    if (!asset || !Number.isFinite(quantity) || quantity <= 0) {
        showMessage("Please enter a valid quantity.", "error");
        return;
    }

    const tradeValue = asset.price * quantity;

    if (!Number.isFinite(tradeValue) ||
        tradeValue > 1000000000000) {
        showMessage("Trade amount is too large.", "error");
        return;
    }

    // Demo-only risk limit for both long and short positions.
    if (tradeValue > account.balance) {
        showMessage("Insufficient demo funds for this trade.", "error");
        return;
    }

    const position = {
        id: Date.now() + Math.random(),
        symbol: symbol,
        direction: direction,
        quantity: quantity,
        entryPrice: asset.price
    };

    account.positions.push(position);

    saveAccount();
    renderAll();

    showMessage(
        direction + " order opened successfully in demo mode.",
        "success"
    );
}

function closePosition(id) {
    const index = account.positions.findIndex(
        position => String(position.id) === String(id)
    );

    if (index === -1) return;

    const position = account.positions[index];
    const asset = getAsset(position.symbol);

    if (!asset) return;

    const multiplier = position.direction === "BUY" ? 1 : -1;

    const pnl = (asset.price - position.entryPrice) *
        position.quantity * multiplier;

    account.balance += pnl;

    account.history.push({
        symbol: position.symbol,
        direction: position.direction,
        quantity: position.quantity,
        entryPrice: position.entryPrice,
        exitPrice: asset.price,
        pnl: pnl,
        closedAt: new Date().toISOString()
    });

    account.positions.splice(index, 1);

    saveAccount();
    renderAll();

    showMessage("Position closed successfully.", "success");
}

// Market search
document.getElementById("search").addEventListener("input", event => {
    renderMarkets(event.target.value);
});

// Asset selection
document.getElementById("assetSelect").addEventListener("change", updateTradePreview);

// Quantity changes
document.getElementById("quantity").addEventListener("input", updateTradePreview);

// Buy and sell buttons
document.getElementById("buyBtn").addEventListener("click", () => {
    setDirection("BUY");
});

document.getElementById("sellBtn").addEventListener("click", () => {
    setDirection("SELL");
});

// Execute order
document.getElementById("executeBtn").addEventListener("click", executeTrade);

// Market trade shortcuts
document.getElementById("marketTable").addEventListener("click", event => {
    const button = event.target.closest("[data-trade]");

    if (!button) return;

    document.getElementById("assetSelect").value =
        button.dataset.trade;

    updateTradePreview();

    document.getElementById("trade").scrollIntoView({
        behavior: "smooth"
    });
});

// Close positions
document.getElementById("positionsTable").addEventListener("click", event => {
    const button = event.target.closest("[data-close]");

    if (!button) return;

    closePosition(button.dataset.close);
});

// Reset demo account
document.getElementById("resetBtn").addEventListener("click", () => {
    const confirmed = confirm(
        "Reset your demo account? All positions and trade history will be lost."
    );

    if (!confirmed) return;

    account = {
        balance: initialBalance,
        positions: [],
        history: []
    };

    saveAccount();
    renderAll();
    showMessage("Demo account has been reset.", "success");
});

// Simulated market price movements.
// These are NOT real exchange prices.
function updateSimulatedPrices() {
    assets.forEach(asset => {
        const movement = (Math.random() - 0.5) * 0.002;

        asset.price = Math.max(
            0.0001,
            asset.price * (1 + movement)
        );

        asset.change += movement * 100;
    });

    renderAll();
    updateTradePreview();
}

// Start the platform
populateAssets();
renderAll();
setDirection("BUY");

setInterval(updateSimulatedPrices, 5000);
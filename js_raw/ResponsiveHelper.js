/*
	Sizes the row of language tabs to fit the window.

	The tabs come in three sizes (large, medium and small). The largest size that fits on one row
	is used. If none does (there are a lot of languages now), the tabs wrap onto more rows, and the
	tab page below is moved down to make room for them.
*/
export class ResponsiveHelper{

	constructor(){

		//for scope resolution in call backs
		var me=this;

		//bind an event for when the window resizes
		$(document).ready(function(){
			$(window).resize( function(e){
				me.onResize(me, e);
			});

			me.onResize(me, null);

			//the tab that's in front changes with the selected tab (this runs after TabManager's click handler)
			$('#topTabs').on('click', 'li', function(){ me.layerTabs(); });
		});

	}

	//when the window resizes...
	onResize(me, e){

		var container = $('#topTabsContainer');
		var tabs = $('#topTabs');
		var area = $('#divTabbedArea');

		//the sizes to try, biggest first ('' is the normal, large size)
		var modes = ['', 'mediumMode', 'smallMode'];
		var setMode = function(mode, wrap){
			container.removeClass('smallMode mediumMode wrapMode').addClass(mode + ((wrap)?' wrapMode':''));
		};

		//once the size is settled, stack the rows the right way
		setTimeout(function(){ me.layerTabs(); }, 0);

		//start from one row, with the tab page in its usual spot
		area.css('top', '');

		//room for the tabs (the list starts a little in from the left)
		var room = container.width() - parseInt(tabs.css('margin-left'));

		//use the biggest size that fits on one row...
		for(var i=0; i<modes.length; i++){
			setMode(modes[i], false);
			if(tabs.outerWidth() <= room)
				return;
		}

		//...otherwise the biggest size that fits on two rows (or the smallest size, on as many rows as it takes)
		for(var i=0; i<modes.length; i++){
			setMode(modes[i], false);
			if(tabs.outerWidth() <= room*2 - 120 || i==modes.length-1)
				break;
		}

		//let the tabs wrap, and move the tab page down by however much taller the tabs got
		var oneRow = tabs.outerHeight();
		setMode(modes[i], true);
		var extra = tabs.outerHeight() - oneRow;
		area.css('top', (parseInt(area.css('top')) + extra) + 'px');
	}


	//Stack the tabs so each row is in front of the row above it (rows overlap when they wrap), and the
	//selected tab is in front of the rest of its own row, but still behind the rows below it
	layerTabs(){

		var rowTops = [];
		$('#topTabs li').each(function(){

			//the selected tab is raised a little, so its row is found with some slack
			var top = this.offsetTop;
			var row = rowTops.findIndex(function(t){ return Math.abs(t - top) < 15; });
			if(row<0){ rowTops.push(top); row = rowTops.length-1; }

			$(this).css('z-index', row*10 + ($(this).hasClass('activeTab') ? 5 : 1));
		});
	}

}

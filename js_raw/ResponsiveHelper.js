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

}
